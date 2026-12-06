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
  how: z.array(z.string()).default([]),
  known: z.array(z.number().int()),
  knownBeforeGiveUp: z.number().int().nullable().default(null),
  misses: z.number().int(),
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
}

/** What a guess did. */
export type AcrosticVerdict = "answer" | "word" | "key" | "already" | "miss" | "wait";

interface Target {
  kind: "answer" | "word" | "key";
  text: string;
  cells: ReadonlyArray<number>;
}

const OTHER = /[^А-Я]/gu;
const SPACE = /\s/u;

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
        target.kind === "answer" && !target.cells.every((cell) => state.known.includes(cell));
      const distance = typoDistance(typed, target.text);
      return closed && distance <= typoTolerance(target.text.length) ? [{ distance, target }] : [];
    })
    .toSorted((left, right) => left.distance - right.distance);
  return near.slice(0, 1).map((hit) => hit.target);
}

function targetsOf(day: AcrosticDay): Array<Target> {
  const answers = day.clues.flatMap((clue) =>
    [clue.answer, ...(clue.alt_answers ?? [])].map((text): Target => ({
      cells: clue.cells,
      kind: "answer",
      text: normalize(text),
    })),
  );
  const words = parseFact(day.fact)
    .flatMap((word) => wordTargets(word))
    .filter((target) => target.text.length > 1);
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
  return { gaveUp: false, guesses: 0, how: [], known: [], knownBeforeGiveUp: null, misses: 0 };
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
 * Checks one guess against every clue answer, every word of the fact and the key phrase.
 *
 * @param day - The puzzle.
 * @param state - Current state.
 * @param text - What the player typed.
 * @param final - True when the player pressed Enter; only then a wrong guess counts as a miss.
 * @returns New state and what happened.
 */
export function guess(
  day: AcrosticDay,
  state: AcrosticState,
  text: string,
  final: boolean,
): GuessResult {
  const typed = normalize(text);
  const targets = targetsOf(day);
  const exact = targets.filter((target) => target.text === typed);
  const hits = exact.length === 0 && final ? nearAnswers(targets, typed, state) : exact;
  const first = hits[0];
  if (typed === "" || first === undefined) {
    return final && typed !== ""
      ? { state: { ...state, misses: state.misses + 1 }, verdict: "miss" }
      : { state, verdict: "wait" };
  }
  const isOpen = (target: Target): boolean =>
    target.cells.every((cell) => state.known.includes(cell));
  const longer = targets.some(
    (target) =>
      target.text.length > typed.length && target.text.startsWith(typed) && !isOpen(target),
  );
  if (!final && longer) {
    return { state, verdict: "wait" };
  }
  const fresh = hits.filter((target) => !isOpen(target));
  const opened = fresh[0];
  if (opened === undefined) {
    return { state, verdict: "already" };
  }
  const known = [...new Set([...state.known, ...fresh.flatMap((target) => target.cells)])].toSorted(
    (left, right) => left - right,
  );
  let how = [...state.how];
  const filled = [...state.known];
  for (const target of fresh) {
    filled.push(...target.cells);
    how = markHow(day, how, filled, target.kind === "answer" ? "answer" : "text");
  }
  return { state: { ...state, guesses: state.guesses + 1, how, known }, verdict: opened.kind };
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
 * Builds the spoiler-free emoji row of the original share text, one square per clue.
 *
 * @param day - The puzzle.
 * @param state - Finished state.
 * @returns ⬛ given up, 🟦 opened by fact words or the key, 🟩 typed.
 */
export function shareSquares(day: AcrosticDay, state: AcrosticState): string {
  return day.clues
    .map((_clue, index) => {
      const mark = state.how[index] ?? "";
      if (mark === "gave") {
        return "⬛";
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
