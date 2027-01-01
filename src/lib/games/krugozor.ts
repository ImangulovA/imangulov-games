import { z } from "zod";

import { lenientMatch, numeral } from "@/lib/games/lenient";

/** Hearts every quiz starts with. */
export const HEARTS = 3;
/** Orbs needed to take the day, out of twelve. */
export const WIN_ORBS = 6;
const LONG_QUIZ = 8;
const THIRDS = 3;
const LONG_THRESHOLDS = [2, 5, 10];

const common = {
  id: z.string(),
  note: z.string().optional(),
  prompt: z.string(),
  section: z.string(),
  title: z.string(),
};
const itemSchema = z.object({
  a: z.string(),
  alt: z.array(z.string()).optional(),
  credit: z.string().optional(),
  focus: z.tuple([z.number(), z.number()]).optional(),
  img: z.string().optional(),
  link: z.string().optional(),
  q: z.string(),
  /** Zoom factors shown before the whole picture, in place of ZOOM (zoom mode only). */
  steps: z.array(z.number().positive()).nonempty().optional(),
});

const puzzleSchema = z.discriminatedUnion("engine", [
  z.object({
    ...common,
    cols: z.tuple([z.string(), z.string()]).optional(),
    engine: z.literal("pairs"),
    /** Source line for the pictures, when the left column is pictures. */
    images: z.string().optional(),
    left: z.array(z.string()),
    lorder: z.array(z.number()),
    /** One picture per left item (same index): the left column shows these instead of the labels. */
    pics: z.array(z.object({ credit: z.string().optional(), img: z.string(), link: z.string().optional() })).optional(),
    right: z.array(z.string()),
    rorder: z.array(z.number()),
  }),
  z.object({
    ...common,
    cards: z.array(z.object({ g: z.number(), t: z.string() })),
    engine: z.literal("groups"),
    labels: z.array(z.string()),
  }),
  z.object({ ...common, engine: z.literal("input"), items: z.array(itemSchema) }),
  z.object({
    ...common,
    engine: z.literal("reveal"),
    items: z.array(itemSchema),
    mode: z.enum(["zoom", "pixel", "full"]),
  }),
]);

/** One day of Кругозор: four quizzes. */
export const krugozorDaySchema = z.object({ puzzles: z.array(puzzleSchema) });
export type KrugozorDay = z.infer<typeof krugozorDaySchema>;
export type Quiz = z.infer<typeof puzzleSchema>;
export type QuizItem = z.infer<typeof itemSchema>;

const quizStateSchema = z.object({
  done: z.boolean(),
  freeEnd: z.boolean(),
  gaveUp: z.boolean(),
  guesses: z.record(z.string(), z.array(z.string())),
  hearts: z.number(),
  lost: z.record(z.string(), z.number()).default({}),
  ok: z.record(z.string(), z.boolean()),
  scored: z.number().nullable(),
  /** What the player typed for a question answered right (typed quizzes); missing in states saved before 2026-12-31. */
  typed: z.record(z.string(), z.string()).optional(),
  wrongPairs: z.array(z.string()),
});
export type QuizState = z.infer<typeof quizStateSchema>;

/** What the player did in the four quizzes of a day. */
export const krugozorStateSchema = z.object({ quizzes: z.array(quizStateSchema) });
export type KrugozorState = z.infer<typeof krugozorStateSchema>;

/**
 * Creates the state of an untouched day.
 *
 * @param day - The day.
 * @returns Fresh state: three hearts in every quiz.
 */
export function newKrugozorState(day: Readonly<KrugozorDay>): KrugozorState {
  return {
    quizzes: day.puzzles.map(() => ({
      done: false,
      freeEnd: false,
      gaveUp: false,
      guesses: {},
      hearts: HEARTS,
      lost: {},
      ok: {},
      scored: null,
      wrongPairs: [],
    })),
  };
}

/**
 * Normalises an answer the way the original does (krugozor logic.js norm): case, ё/е, punctuation and spaces
 * do not matter, Roman numerals and ordinals become digits.
 *
 * @param text - Answer.
 * @returns Normalised answer.
 */
export function norm(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll(/[«»"“”'’.,!?:;()\-–—]/gu, " ")
    .split(/\s+/u)
    .filter((word) => word !== "")
    .map((word) => numeral(word))
    .join("");
}

/**
 * Checks a typed answer leniently (see `src/lib/games/lenient.ts`): wider than the original on purpose.
 *
 * @param guess - Typed answer.
 * @param answer - Right answer; either side of «→», «—», «/» or a bracket also counts.
 * @returns True when the answer is accepted.
 */
export function matches(guess: string, answer: string): boolean {
  return lenientMatch(guess, answer);
}

/**
 * Counts the things to answer in a quiz.
 *
 * @param quiz - The quiz.
 * @returns Number of pairs, cards or questions.
 */
export function itemCount(quiz: Readonly<Quiz>): number {
  if (quiz.engine === "pairs") {
    return quiz.left.length;
  }
  return quiz.engine === "groups" ? quiz.cards.length : quiz.items.length;
}

/**
 * Lists how many right answers each of the three orbs takes.
 *
 * @param count - Number of things to answer.
 * @returns Three thresholds: 2, 5 and 10 for long quizzes, thirds for short ones.
 */
export function thresholds(count: number): Array<number> {
  if (count < LONG_QUIZ) {
    return [Math.ceil(count / THIRDS), Math.ceil((2 * count) / THIRDS), count];
  }
  return LONG_THRESHOLDS.map((threshold) => Math.min(threshold, count));
}

/**
 * Counts the right answers of a quiz.
 *
 * @param state - Quiz state.
 * @returns Number of right answers.
 */
export function correctCount(state: Readonly<QuizState>): number {
  return Object.values(state.ok).filter(Boolean).length;
}

/**
 * Counts the orbs a quiz has earned; answers given after the hearts ran out do not count.
 *
 * @param quiz - The quiz.
 * @param state - Quiz state.
 * @returns Orbs, 0 to 3.
 */
export function orbsOf(quiz: Readonly<Quiz>, state: Readonly<QuizState>): number {
  const scored = state.scored ?? correctCount(state);
  return thresholds(itemCount(quiz)).filter((threshold) => scored >= threshold).length;
}

/**
 * Tells whether the quiz still takes answers: either in play, or played on for fun after the hearts ran out.
 *
 * @param state - Quiz state.
 * @returns True when answers are accepted.
 */
export function isPlayable(state: Readonly<QuizState>): boolean {
  return !state.done || (state.scored !== null && !state.freeEnd);
}

function settle(quiz: Readonly<Quiz>, state: Readonly<QuizState>): QuizState {
  const count = itemCount(quiz);
  const all =
    quiz.engine === "groups"
      ? Object.keys(state.ok).length === count
      : correctCount(state) === count;
  if (state.scored !== null) {
    return all ? { ...state, freeEnd: true } : state;
  }
  if (state.hearts <= 0) {
    return { ...state, done: true, freeEnd: all, scored: correctCount(state) };
  }
  return all ? { ...state, done: true } : state;
}

function miss(state: Readonly<QuizState>, key: string): QuizState {
  if (state.scored !== null) {
    return state;
  }
  const hearts = state.hearts - 1;
  return { ...state, hearts, lost: { ...state.lost, [key]: HEARTS - hearts } };
}

/**
 * Tells how many hearts were gone once a wrong answer was given.
 *
 * @param state - Quiz state.
 * @param key - The answer: `c3` for a card, `p0-2` for a pair, `g1:text` for a typed guess.
 * @returns 1 to 3, or 0 when the answer was given after the score was recorded.
 */
export function lostAt(state: Readonly<QuizState>, key: string): number {
  return state.lost[key] ?? 0;
}

/**
 * Partners on the other side that were already tried, and missed, with one item.
 *
 * @param state - Quiz state.
 * @param side - Column of the picked item.
 * @param index - Index of the picked item.
 * @returns Indexes in the other column.
 */
export function triedPartners(
  state: Readonly<QuizState>,
  side: "left" | "right",
  index: number,
): Array<number> {
  const partners: Array<number> = [];
  for (const pair of state.wrongPairs) {
    const [left, right] = pair.split("-").map(Number);
    if (left === undefined || right === undefined) {
      continue;
    }
    if (side === "left" && left === index) {
      partners.push(right);
    } else if (side === "right" && right === index) {
      partners.push(left);
    }
  }
  return partners;
}

/**
 * Tries a pair of the two columns.
 *
 * @param quiz - The quiz.
 * @param state - Quiz state.
 * @param left - Index in the left column.
 * @param right - Index in the right column.
 * @returns New state; unchanged when the pair was already tried.
 */
export function tryPair(
  quiz: Readonly<Quiz>,
  state: Readonly<QuizState>,
  left: number,
  right: number,
): QuizState {
  const key = `${String(left)}-${String(right)}`;
  if (!isPlayable(state) || state.ok[String(left)] === true || state.wrongPairs.includes(key)) {
    return state;
  }
  if (left === right) {
    return settle(quiz, { ...state, ok: { ...state.ok, [String(left)]: true } });
  }
  return settle(quiz, { ...miss(state, `p${key}`), wrongPairs: [...state.wrongPairs, key] });
}

/**
 * Puts a card into a group; every card gets one try.
 *
 * @param quiz - The quiz.
 * @param state - Quiz state.
 * @param card - Card index.
 * @param right - Whether the chosen group is the card's group.
 * @returns New state.
 */
export function sortCard(
  quiz: Readonly<Quiz>,
  state: Readonly<QuizState>,
  card: number,
  right: boolean,
): QuizState {
  if (!isPlayable(state) || state.ok[String(card)] !== undefined) {
    return state;
  }
  const next = {
    ...(right ? state : miss(state, `c${String(card)}`)),
    ok: { ...state.ok, [String(card)]: right },
  };
  return settle(quiz, next);
}

/** One orb of a quiz: how many of its right answers are in, out of how many it takes. */
export interface OrbPart {
  /** Right answers counted towards this orb. */
  filled: number;
  /** Right answers this orb takes. */
  of: number;
}

/**
 * Splits the score of a quiz over its three orbs: full ones, the one being filled, empty ones.
 *
 * @param quiz - The quiz.
 * @param state - Quiz state.
 * @returns Three parts, in order.
 */
export function orbParts(quiz: Readonly<Quiz>, state: Readonly<QuizState>): Array<OrbPart> {
  const scored = state.scored ?? correctCount(state);
  const steps = thresholds(itemCount(quiz));
  let partial = false;
  return steps.map((step, index) => {
    const previous = index === 0 ? 0 : (steps[index - 1] ?? 0);
    if (scored >= step) {
      return { filled: 1, of: 1 };
    }
    if (partial) {
      return { filled: 0, of: 1 };
    }
    partial = true;
    return { filled: scored - previous, of: step - previous };
  });
}

/**
 * Counts the cards of a sorting quiz still to sort, per group.
 *
 * @param quiz - Sorting quiz.
 * @param state - Quiz state.
 * @returns One count per label.
 */
export function leftInGroups(
  quiz: Readonly<Extract<Quiz, { engine: "groups" }>>,
  state: Readonly<QuizState>,
): Array<number> {
  return quiz.labels.map(
    (_label, group) =>
      quiz.cards.filter((card, index) => card.g === group && state.ok[String(index)] === undefined)
        .length,
  );
}

/**
 * Indexes of a quiz's items in display order: the ones still to answer first, the answered ones
 * after them, each part in its original order, so finished items sink to the bottom.
 *
 * @param count - Number of items.
 * @param state - Quiz state; an item is answered once `ok` has its index.
 * @returns Item indexes, open first.
 */
export function openFirst(count: number, state: Readonly<QuizState>): Array<number> {
  const all = Array.from({ length: count }, (_value, index) => index);
  const answered = (index: number): boolean => state.ok[String(index)] !== undefined;
  return [...all.filter((index) => !answered(index)), ...all.filter((index) => answered(index))];
}

/** Outcome of a typed answer. */
export type Verdict = "right" | "wrong" | "repeat" | "ignored";

/** A typed answer checked: the new state and what happened. */
export interface Checked {
  /** New quiz state. */
  state: QuizState;
  /** What happened. */
  verdict: Verdict;
}

/**
 * Checks a typed answer; repeating the same wrong answer costs nothing.
 *
 * @param quiz - The quiz.
 * @param state - Quiz state.
 * @param index - Question index.
 * @param item - The question.
 * @param guess - Typed answer.
 * @returns The new state and the verdict.
 */
export function submitAnswer(
  quiz: Readonly<Quiz>,
  state: Readonly<QuizState>,
  index: number,
  item: Readonly<QuizItem>,
  guess: string,
): Checked {
  const typed = guess.trim();
  const key = String(index);
  const tried = state.guesses[key] ?? [];
  if (!isPlayable(state) || state.ok[key] === true || typed === "") {
    return { state, verdict: "ignored" };
  }
  if (tried.some((previous) => norm(previous) === norm(typed))) {
    return { state, verdict: "repeat" };
  }
  if ([item.a, ...(item.alt ?? [])].some((answer) => matches(typed, answer))) {
    return {
      state: settle(quiz, {
        ...state,
        ok: { ...state.ok, [key]: true },
        typed: { ...state.typed, [key]: typed },
      }),
      verdict: "right",
    };
  }
  const next = {
    ...miss(state, `g${key}:${typed}`),
    guesses: { ...state.guesses, [key]: [...tried, typed] },
  };
  return { state: settle(quiz, next), verdict: "wrong" };
}

/**
 * The player's own accepted answer, when it reads differently from the shown one.
 *
 * @param state - Quiz state.
 * @param index - Question index.
 * @param item - The question.
 * @returns What the player typed, or null when nothing was kept or it equals the shown answer.
 */
export function ownAnswer(state: Readonly<QuizState>, index: number, item: Readonly<QuizItem>): string | null {
  const typed = state.typed?.[String(index)];
  if (typed === undefined || norm(typed) === norm(item.a)) {
    return null;
  }
  return typed;
}

/**
 * Stops a quiz and opens its answers.
 *
 * @param state - Quiz state.
 * @returns New state.
 */
export function openAnswers(state: Readonly<QuizState>): QuizState {
  return state.scored === null
    ? { ...state, done: true, gaveUp: true }
    : { ...state, freeEnd: true };
}

/** Separator between the words of a {@link maskHint} mask: the page shows it as a wide gap. */
export const WORD_GAP = "   ";

/**
 * Shows the shape of an answer after a miss: underscores, and the first letter after two misses.
 * Words are joined with {@link WORD_GAP}, so an answer of several words shows where each one ends.
 *
 * @param answer - Right answer.
 * @param misses - Wrong tries on this question.
 * @returns The mask, or an empty string before the first miss.
 */
export function maskHint(answer: string, misses: number): string {
  if (misses === 0) {
    return "";
  }
  const main = (answer.split(/—|\(/u)[0] ?? "").trim();
  return main
    .split(/\s+/u)
    .map((word, at) =>
      Array.from(word, (letter, index) => {
        if (letter === "-" || (at === 0 && index === 0 && misses >= 2)) {
          return letter;
        }
        return "_";
      }).join(" "),
    )
    .join(WORD_GAP);
}

/**
 * Cards of a sorting quiz that need no choice any more: once every card still to sort belongs to one group,
 * each of them can only go there.
 *
 * @param quiz - Sorting quiz.
 * @param state - Quiz state.
 * @returns Indexes of those cards; empty while two groups still have cards, before the first card is sorted,
 *   or when the quiz takes no answers.
 */
export function forcedCards(
  quiz: Readonly<Extract<Quiz, { engine: "groups" }>>,
  state: Readonly<QuizState>,
): Array<number> {
  if (!isPlayable(state) || Object.keys(state.ok).length === 0) {
    return [];
  }
  const open: Array<number> = [];
  const groups = new Set<number>();
  quiz.cards.forEach((card, index) => {
    if (state.ok[String(index)] === undefined) {
      open.push(index);
      groups.add(card.g);
    }
  });
  return groups.size === 1 ? open : [];
}

/**
 * Puts every forced card (see {@link forcedCards}) into its group as a right answer, at no cost.
 *
 * @param quiz - Sorting quiz.
 * @param state - Quiz state.
 * @returns New state; unchanged when no card is forced.
 */
export function sortForced(
  quiz: Readonly<Extract<Quiz, { engine: "groups" }>>,
  state: Readonly<QuizState>,
): QuizState {
  const forced = forcedCards(quiz, state);
  if (forced.length === 0) {
    return state;
  }
  const ok = { ...state.ok };
  for (const index of forced) {
    ok[String(index)] = true;
  }
  return settle(quiz, { ...state, ok });
}

/**
 * The pair of a matching quiz that is left when all others are found: it needs no choice.
 *
 * @param quiz - Matching quiz.
 * @param state - Quiz state.
 * @returns Its index (the same on both sides), or null while two or more pairs are open, before the first pair
 *   is found, or when the quiz takes no answers.
 */
export function lastPair(
  quiz: Readonly<Extract<Quiz, { engine: "pairs" }>>,
  state: Readonly<QuizState>,
): number | null {
  if (!isPlayable(state) || correctCount(state) === 0) {
    return null;
  }
  const open = quiz.lorder.filter((index) => state.ok[String(index)] !== true);
  return open.length === 1 ? (open[0] ?? null) : null;
}

/**
 * Counts the orbs of a whole day.
 *
 * @param day - The day.
 * @param state - What the player did.
 * @returns Orbs, 0 to 12.
 */
export function dayOrbs(day: Readonly<KrugozorDay>, state: Readonly<KrugozorState>): number {
  return day.puzzles.reduce((sum, quiz, index) => {
    const each = state.quizzes[index];
    return each === undefined ? sum : sum + orbsOf(quiz, each);
  }, 0);
}

/**
 * Tells whether the day is taken: enough orbs, whether or not every quiz is over.
 *
 * @param day - The day.
 * @param state - What the player did.
 * @returns True from {@link WIN_ORBS} orbs on.
 */
export function dayWon(day: Readonly<KrugozorDay>, state: Readonly<KrugozorState>): boolean {
  return dayOrbs(day, state) >= WIN_ORBS;
}
