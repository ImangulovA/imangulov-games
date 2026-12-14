import { z } from "zod";

import { typoDistance, typoTolerance } from "@/lib/games/lenient";

const clueSchema = z.object({
  alt_answers: z.array(z.string()).optional(),
  answer: z.string(),
  cells: z.array(z.number().int().positive()),
  clue: z.string(),
  display: z.string().optional(),
});

/** One day of the Acrostic as shipped in `public/games/acrosstikh/`. */
export const acrosticDaySchema = z.object({
  clues: z.array(clueSchema),
  fact: z.string(),
  key: z.string(),
  key_note: z.string().nullish(),
  source: z.object({ title: z.string(), url: z.string() }).nullish(),
});
export type AcrosticDay = z.infer<typeof acrosticDaySchema>;

/** Saved state of a day. */
export const acrosticStateSchema = z.object({
  gaveUp: z.boolean(),
  guesses: z.number().int(),
  /** Cells opened by «Открыть букву» / «Открыть слово»; each one is a hint, +1 minute to the total. */
  hinted: z.array(z.number().int()).default([]),
  how: z.array(z.string()).default([]),
  known: z.array(z.number().int()),
  knownBeforeGiveUp: z.number().int().nullable().default(null),
  misses: z.number().int(),
  /** Clue indices in the order they became fully open; several opened by one move go in clue order. */
  order: z.array(z.number().int()).default([]),
});
export type AcrosticState = z.infer<typeof acrosticStateSchema>;

/** One piece of the fact: a numbered letter cell or a fixed punctuation mark. */
export type FactToken =
  { kind: "cell"; cell: number; letter: string } | { kind: "glyph"; glyph: string };

/** Outcome of one guess. */
export interface GuessResult {
  /** State after the guess. */
  state: AcrosticState;
  /** What the guess did. */
  verdict: AcrosticVerdict;
  /** What the answer box shows now: the typed text, or empty after a hit that is not held. */
  text: string;
  /** Hit still kept in the box because a longer unopened target starts with it; pass it to the next guess. */
  held: string;
}

/** What a guess did. */
export type AcrosticVerdict = "answer" | "part" | "word" | "key" | "already" | "miss" | "wait";

interface Target {
  kind: "answer" | "part" | "word" | "key";
  text: string;
  cells: ReadonlyArray<number>;
}

const OTHER = /[^А-Я]/gu;
const SPACE = /\s/u;
const SPACES = /\s+/u;

/**
 * Folds text to the puzzle alphabet: upper case, Ё as Е, letters only.
 *
 * @param text - Anything the player typed or the puzzle holds.
 * @returns Puzzle letters only.
 */
export function normalize(text: string): string {
  return text.toUpperCase().replaceAll("Ё", "Е").replaceAll(OTHER, "");
}

/**
 * Splits the fact into words of numbered cells; cell numbers start at 1.
 *
 * @param fact - The hidden sentence.
 * @returns Words, each a list of cells and punctuation marks.
 */
export function parseFact(fact: string): Array<Array<FactToken>> {
  const words: Array<Array<FactToken>> = [];
  let current: Array<FactToken> = [];
  let cell = 0;
  for (const char of fact) {
    const letter = normalize(char);
    if (letter !== "") {
      cell += 1;
      current.push({ cell, kind: "cell", letter });
    } else if (SPACE.test(char)) {
      if (current.length > 0) {
        words.push(current);
        current = [];
      }
    } else {
      current.push({ glyph: char, kind: "glyph" });
    }
  }
  if (current.length > 0) {
    words.push(current);
  }
  return words;
}

/**
 * Splits a clue answer into its words as `display` writes it («Ада Лавлейс»), so a space shows on the board;
 * a hyphen stays inside its word as a mark. Falls back to one word when `display` holds other letters.
 *
 * @param clue - One clue of the day.
 * @returns Words, each a list of cells and punctuation marks; cells in answer order.
 */
export function answerWords(clue: AcrosticDay["clues"][number]): Array<Array<FactToken>> {
  const display = clue.display ?? clue.answer;
  if (normalize(display) !== normalize(clue.answer)) {
    return [clue.cells.map((cell, at) => ({ cell, kind: "cell", letter: clue.answer[at] ?? "" }))];
  }
  const words: Array<Array<FactToken>> = [[]];
  let at = 0;
  for (const char of display) {
    const letter = normalize(char);
    if (letter !== "") {
      words
        .at(-1)
        ?.push({ cell: clue.cells[at] ?? 0, kind: "cell", letter: clue.answer[at] ?? letter });
      at += 1;
    } else if (SPACE.test(char)) {
      words.push([]);
    } else {
      words.at(-1)?.push({ glyph: char, kind: "glyph" });
    }
  }
  return words.filter((word) => word.length > 0);
}

/**
 * Length of the longest word in tokens, punctuation included: the board sizes its cells so that word fits one line.
 *
 * @param words - Words of the fact or of the answers.
 * @returns Token count of the longest word, at least 1.
 */
export function longestWord(words: ReadonlyArray<ReadonlyArray<FactToken>>): number {
  return Math.max(1, ...words.map((word) => word.length));
}

/** Smallest cell width in px; a word that cannot fit one line at this size is hyphenated instead (owner, 2026-12-06). */
export const MIN_CELL = 18;
const CELL_GAP = 3;

/**
 * How many cells (punctuation counted as a cell) fit one line of the given width at the smallest cell size.
 *
 * @param width - Content width of the line in px.
 * @returns Cells per line, at least 2.
 */
export function capacityOf(width: number): number {
  return Math.max(2, Math.floor((width + CELL_GAP) / (MIN_CELL + CELL_GAP)));
}

function isHyphen(token: FactToken | undefined): boolean {
  return token?.kind === "glyph" && token.glyph === "-";
}

/**
 * Places where a word may be broken across lines: the syllable breaks Russian rules allow (TeX ruhyph
 * patterns from the `hyphen` package) and the spot right after a hyphen already in the word.
 *
 * @param word - Tokens of one word.
 * @param hyphenate - Marks every allowed break in a text with "|".
 * @returns Token indexes a new line may start at.
 */
export function breakPoints(
  word: ReadonlyArray<FactToken>,
  hyphenate: (text: string) => string,
): Set<number> {
  const text = word
    .map((token) => (token.kind === "cell" ? token.letter.toLowerCase() : token.glyph))
    .join("");
  const points = new Set<number>();
  let at = 0;
  for (const char of hyphenate(text)) {
    if (char === "|") {
      points.add(at);
    } else {
      at += 1;
    }
  }
  word.forEach((token, index) => {
    if (isHyphen(token) && index > 0 && index < word.length - 1) {
      points.add(index + 1);
    }
  });
  return points;
}

function farthestCut(
  word: ReadonlyArray<FactToken>,
  start: number,
  capacity: number,
  points: ReadonlySet<number>,
): number {
  let cut = 0;
  let atHyphen = 0;
  for (const point of points) {
    const hyphen = isHyphen(word[point - 1]);
    const fits = point > start && point - start <= (hyphen ? capacity : capacity - 1);
    if (fits && point > cut) {
      cut = point;
    }
    if (fits && hyphen && point > atHyphen) {
      atHyphen = point;
    }
  }
  return atHyphen > 0 ? atHyphen : cut;
}

/**
 * Splits a word too long for one line into pieces at allowed breaks, a hyphen already in the word first; every
 * piece but the last ends with a hyphen. A word that fits, or has no break that helps, stays whole.
 *
 * @param word - Tokens of one word.
 * @param capacity - Cells per line, from `capacityOf`.
 * @param points - Allowed breaks, from `breakPoints`.
 * @returns Pieces, each meant for its own line.
 */
export function splitWord(
  word: ReadonlyArray<FactToken>,
  capacity: number,
  points: ReadonlySet<number>,
): Array<Array<FactToken>> {
  const pieces: Array<Array<FactToken>> = [];
  let start = 0;
  while (word.length - start > capacity) {
    const cut = farthestCut(word, start, capacity, points);
    if (cut === 0) {
      break;
    }
    const piece = word.slice(start, cut);
    pieces.push(isHyphen(piece.at(-1)) ? piece : [...piece, { glyph: "-", kind: "glyph" }]);
    start = cut;
  }
  pieces.push(word.slice(start));
  return pieces;
}

function cellsOf(word: ReadonlyArray<FactToken>): Array<number> {
  return word.flatMap((token) => (token.kind === "cell" ? [token.cell] : []));
}

function wordTarget(tokens: ReadonlyArray<FactToken>): Target {
  return {
    cells: cellsOf(tokens),
    kind: "word",
    text: tokens.map((token) => (token.kind === "cell" ? token.letter : "")).join(""),
  };
}

/**
 * Targets of one fact word, as in the original (acrosstikh engine.js buildTargets): every run of letters
 * between punctuation marks, plus the whole word when a mark sits inside it («Рио-де-Жанейро»).
 *
 * @param word - Tokens of one word.
 * @returns Word targets, possibly one letter long.
 */
function wordTargets(word: ReadonlyArray<FactToken>): Array<Target> {
  const runs: Array<Array<FactToken>> = [[]];
  for (const token of word) {
    if (token.kind === "cell") {
      runs.at(-1)?.push(token);
    } else {
      runs.push([]);
    }
  }
  const targets = runs.flatMap((run) => (run.length > 0 ? [wordTarget(run)] : []));
  const inner = word.some((token, at) => token.kind === "glyph" && at > 0 && at < word.length - 1);
  return inner ? [...targets, wordTarget(word)] : targets;
}

/**
 * On Enter, a clue answer still closed that the text misses by a few typos (lenient matching, owner
 * 2026-12-06): the closest one wins.
 *
 * @param targets - Everything that can be guessed.
 * @param typed - Normalised text.
 * @param state - Current state.
 * @returns The closest closed answer, or nothing.
 */
function nearAnswers(
  targets: ReadonlyArray<Target>,
  typed: string,
  state: AcrosticState,
): Array<Target> {
  const near = targets
    .flatMap((target) => {
      const closed =
        (target.kind === "answer" || target.kind === "part") &&
        !target.cells.every((cell) => state.known.includes(cell));
      const distance = typoDistance(typed, target.text);
      return closed && distance <= typoTolerance(target.text.length) ? [{ distance, target }] : [];
    })
    .toSorted((left, right) => left.distance - right.distance);
  return near.slice(0, 1).map((hit) => hit.target);
}

/**
 * Each word of a clue answer of several words («Юго Экитике», «Йом-кипур»), as its display form splits it,
 * opens its own cells alone (owner, 2026-12-09). A one-word answer has no parts.
 *
 * @param clue - One clue of the day.
 * @returns Part targets.
 */
function partTargets(clue: AcrosticDay["clues"][number]): Array<Target> {
  const parts = answerWords(clue).flatMap((word) => wordTargets(word));
  if (parts.length < 2) {
    return [];
  }
  for (const part of parts) {
    part.kind = "part";
  }
  return parts;
}

/**
 * Everything that can be guessed, one-letter words («к», «и») included: the original left them out, so
 * they could not be opened at all (owner's bug report, day 6, 2026-12-09).
 *
 * @param day - The puzzle.
 * @returns Targets.
 */
function targetsOf(day: AcrosticDay): Array<Target> {
  const answers = day.clues.flatMap((clue) => [
    ...[clue.answer, ...(clue.alt_answers ?? [])].map((text): Target => ({
      cells: clue.cells,
      kind: "answer",
      text: normalize(text),
    })),
    ...partTargets(clue),
  ]);
  const words = parseFact(day.fact).flatMap((word) => wordTargets(word));
  const key: Target = {
    cells: day.clues.flatMap((clue) => clue.cells.slice(0, 1)),
    kind: "key",
    text: normalize(day.key),
  };
  return [...answers, ...words, key];
}

/**
 * Starts a day with nothing opened.
 *
 * @returns Empty state.
 */
export function newAcrosticState(): AcrosticState {
  return {
    gaveUp: false,
    guesses: 0,
    hinted: [],
    how: [],
    known: [],
    knownBeforeGiveUp: null,
    misses: 0,
    order: [],
  };
}

/**
 * Tells whether every letter of the fact is open.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @returns True when the day is over.
 */
export function isComplete(day: AcrosticDay, state: AcrosticState): boolean {
  return (
    state.gaveUp ||
    day.clues.every((clue) => clue.cells.every((cell) => state.known.includes(cell)))
  );
}

/**
 * Finds the clue whose answer holds a cell of the fact.
 *
 * @param day - The puzzle.
 * @param cell - Cell number in the fact.
 * @returns Index of the clue, or null when no answer holds the cell.
 */
export function clueOfCell(day: AcrosticDay, cell: number): number | null {
  const index = day.clues.findIndex((clue) => clue.cells.includes(cell));
  return index === -1 ? null : index;
}

/**
 * Splits the key into words of letters for the key block of a finished day.
 *
 * @param key - The key as shipped, words separated by spaces.
 * @returns Words of the key, each a list of letters.
 */
export function keyWords(key: string): Array<Array<string>> {
  return key.split(SPACES).flatMap((word) => (word === "" ? [] : [Array.from(word.toUpperCase())]));
}

function startsLonger(
  targets: ReadonlyArray<Target>,
  typed: string,
  known: ReadonlyArray<number>,
): boolean {
  return targets.some(
    (target) =>
      target.text.length > typed.length &&
      target.text.startsWith(typed) &&
      target.cells.some((cell) => !known.includes(cell)),
  );
}

/**
 * Checks one guess against every clue answer, every word of the fact and the key phrase. As in the
 * original (acrosstikh `engine.js` `match`), matching runs on every keystroke, so a short target inside a
 * longer one ("БОЛЬ" in "БОЛЬШЕ") is counted at once; its text stays in the box (`held`) while a longer
 * unopened target starts with it, so the player keeps typing. When the next letters begin a new word
 * instead, the held part is dropped and the rest is matched on its own.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param text - What the player typed.
 * @param final - True when the player pressed Enter; only then a wrong guess counts as a miss and nothing
 *   is held.
 * @param held - `held` of the previous guess.
 * @returns New state, what happened and what the box shows.
 */
export function guess(
  day: AcrosticDay,
  state: AcrosticState,
  text: string,
  final: boolean,
  held = "",
): GuessResult {
  const typed = normalize(text);
  // While typing, targets already open are ignored: no clearing, no holding (player feedback 2026-12-11:
  // with «в» open, «во...» lost its «в»). Only Enter reports them as already open.
  const targets = targetsOf(day).filter(
    (target) => final || target.cells.some((cell) => !state.known.includes(cell)),
  );
  const isTarget = (value: string): boolean => targets.some((target) => target.text === value);
  const kept = held !== "" && typed.startsWith(held) ? held : "";
  const rest = typed.slice(kept.length);
  if (
    kept !== "" &&
    rest !== "" &&
    !isTarget(typed) &&
    !startsLonger(targets, typed, state.known) &&
    (isTarget(rest) || startsLonger(targets, rest, state.known))
  ) {
    return guess(day, state, rest, final);
  }
  const exact = targets.filter((target) => target.text === typed);
  const hits = exact.length === 0 && final ? nearAnswers(targets, typed, state) : exact;
  const first = hits[0];
  if (typed === "" || first === undefined) {
    return final && typed !== ""
      ? { held: "", state: { ...state, misses: state.misses + 1 }, text, verdict: "miss" }
      : { held: kept, state, text, verdict: "wait" };
  }
  const fresh = hits.filter((target) => target.cells.some((cell) => !state.known.includes(cell)));
  const opened = fresh[0];
  if (opened === undefined) {
    // Reached only on Enter: while typing, open targets are filtered out above.
    return { held: "", state, text: "", verdict: "already" };
  }
  const known = [...new Set([...state.known, ...fresh.flatMap((target) => target.cells)])].toSorted(
    (left, right) => left - right,
  );
  let how = [...state.how];
  const filled = [...state.known];
  for (const target of fresh) {
    filled.push(...target.cells);
    how = markHow(
      day,
      how,
      filled,
      target.kind === "answer" || target.kind === "part" ? "answer" : "text",
    );
  }
  const hold = !final && startsLonger(targets, typed, known);
  const order = [...state.order];
  how.forEach((mark, index) => {
    if (mark !== "" && (state.how[index] ?? "") === "" && !order.includes(index)) {
      order.push(index);
    }
  });
  return {
    held: hold ? typed : "",
    state: { ...state, guesses: state.guesses + 1, how, known, order },
    text: hold ? text : "",
    verdict: opened.kind,
  };
}

/**
 * Records how each clue that has just become fully open was solved, as the original `how` list:
 * "answer" when typed as its answer, "text" when opened by fact words or the key.
 *
 * @param day - The puzzle.
 * @param how - Marks so far, one per clue ("" while unsolved).
 * @param known - Open cells after the move.
 * @param mark - Mark for clues solved by this move.
 * @returns Marks after the move.
 */
function markHow(
  day: AcrosticDay,
  how: ReadonlyArray<string>,
  known: ReadonlyArray<number>,
  mark: string,
): Array<string> {
  return day.clues.map((clue, index) => {
    const previous = how[index] ?? "";
    if (previous !== "") {
      return previous;
    }
    return clue.cells.every((cell) => known.includes(cell)) ? mark : "";
  });
}

/**
 * Opens cells as hints: each cell not open yet is one hint. A clue this completes is marked "help".
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param cells - Cells to open.
 * @returns New state, the same object when nothing was closed.
 */
function openHinted(
  day: AcrosticDay,
  state: AcrosticState,
  cells: ReadonlyArray<number>,
): AcrosticState {
  const fresh = [...new Set(cells)].filter((cell) => !state.known.includes(cell));
  if (fresh.length === 0) {
    return state;
  }
  const known = [...state.known, ...fresh].toSorted((left, right) => left - right);
  const how = markHow(day, state.how, known, "help");
  const order = [...state.order];
  how.forEach((mark, index) => {
    if (mark !== "" && (state.how[index] ?? "") === "" && !order.includes(index)) {
      order.push(index);
    }
  });
  return { ...state, hinted: [...state.hinted, ...fresh], how, known, order };
}

/**
 * «Открыть букву»: opens the one cell the player tapped.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param cell - Cell number in the fact.
 * @returns New state, the same object when the cell is already open.
 */
export function revealLetter(day: AcrosticDay, state: AcrosticState, cell: number): AcrosticState {
  return openHinted(day, state, [cell]);
}

/**
 * «Открыть слово»: opens the rest of a clue's answer; every letter still closed counts as a hint.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param clue - Index of the clue.
 * @returns New state, the same object when the answer is already open.
 */
export function revealClue(day: AcrosticDay, state: AcrosticState, clue: number): AcrosticState {
  return openHinted(day, state, day.clues[clue]?.cells ?? []);
}

/**
 * Counts the closed letters of a clue's answer: the price of «Открыть слово» in hints.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param clue - Index of the clue.
 * @returns Closed letters.
 */
export function closedLetters(day: AcrosticDay, state: AcrosticState, clue: number): number {
  return (day.clues[clue]?.cells ?? []).filter((cell) => !state.known.includes(cell)).length;
}

/**
 * Builds the spoiler-free emoji row of the original share text, one square per clue.
 *
 * @param day - The puzzle.
 * @param state - Finished state.
 * @returns ⬛ given up, 🟨 a letter of it opened by a hint, 🟦 opened by fact words or the key, 🟩 typed.
 */
export function shareSquares(day: AcrosticDay, state: AcrosticState): string {
  return day.clues
    .map((clue, index) => {
      const mark = state.how[index] ?? "";
      if (mark === "gave") {
        return "⬛";
      }
      if (mark === "help" || clue.cells.some((cell) => state.hinted.includes(cell))) {
        return "🟨";
      }
      return mark === "text" ? "🟦" : "🟩";
    })
    .join("");
}

/**
 * Opens everything and marks the day as given up.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @returns Finished state.
 */
export function giveUp(day: AcrosticDay, state: AcrosticState): AcrosticState {
  const known = day.clues.flatMap((clue) => clue.cells).toSorted((left, right) => left - right);
  const how = day.clues.map((_clue, index) => {
    const mark = state.how[index] ?? "";
    return mark === "" ? "gave" : mark;
  });
  return { ...state, gaveUp: true, how, known, knownBeforeGiveUp: state.known.length };
}
