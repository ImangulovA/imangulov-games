import { z } from "zod";

import { anagramMarks, anagramStateSchema, MAX_SCORE } from "@/lib/games/anagram";
import type { AnagramState } from "@/lib/games/anagram";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

const TENTHS = 10;

/** Texts that differ between the two original games (`scoring.js` `marks()`). */
export interface AnagramLegacyTexts {
  /** Marks of a day solved without help: `⭐ без подсказок` (RU) or `⭐` (EN). */
  clean: string;
  /** Marks of a day given up: `💀 сдался` (RU) or `💀` (EN). */
  lost: string;
}

/**
 * Flags by letter position. The original sets `arr[i] = true` on a plain array, so JSON may hold
 * `null` or `false` for the positions never set.
 */
const flagsSchema = z.array(z.boolean().nullable().optional());

function pairOf<Item extends z.ZodType>(item: Item): z.ZodOptional<z.ZodObject<{
  a: z.ZodOptional<Item>;
  b: z.ZodOptional<Item>;
}, z.core.$loose>> {
  return z.looseObject({ a: item.optional(), b: item.optional() }).optional();
}

/**
 * The original resume blob: `engine.snapshot()` of `scoring.js`. Typed letters are NOT stored, only
 * what was revealed; every field is optional because `hydrate()` of the original defaults them.
 */
export const legacyAnagramStateSchema = z.looseObject({
  checks: z.number().optional(),
  clueRevealed: z.boolean().optional(),
  finished: z.boolean().optional(),
  fullReveal: pairOf(z.boolean().nullable()),
  guesses: z.number().optional(),
  revealedFinal: flagsSchema.optional(),
  revealedLetters: pairOf(flagsSchema),
  score: z.number().optional(),
  spentOn: pairOf(z.number().nullable()),
  started: z.boolean().optional(),
  won: z.boolean().optional(),
});
type LegacyAnagramState = z.infer<typeof legacyAnagramStateSchema>;

/** The original result blob: `engine.result()` of `scoring.js` plus `ms` added by the page. */
export const legacyAnagramResultSchema = z.looseObject({
  marks: z.string().optional(),
  max: z.number().optional(),
  ms: z.number().optional(),
  score: z.number().optional(),
  won: z.boolean().optional(),
});

function round1(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}

function indicesOf(flags: ReadonlyArray<boolean | null | undefined> | undefined): Array<number> {
  return (flags ?? []).flatMap((on, index) => (on === true ? [index] : []));
}

function flagsOf(indices: ReadonlyArray<number>, length: number): Array<boolean> {
  const size = Math.max(length, ...indices.map((index) => index + 1));
  return Array.from({ length: size }, (_, index) => indices.includes(index));
}

function sourceOf(
  state: Readonly<LegacyAnagramState>,
  which: "a" | "b",
): AnagramState["a"] {
  const full = state.fullReveal?.[which] === true;
  return {
    checkedOk: false,
    fullReveal: full,
    revealed: indicesOf(state.revealedLetters?.[which]),
    spent: state.spentOn?.[which] ?? 0,
    // Letters need the day's words; `fitAnagramState` fills them in when the day is shown.
    typed: [],
  };
}

/**
 * Turns an original resume blob (and result) into this game's state.
 *
 * @param original - Parsed original state.
 * @param finished - Whether the record is finished.
 * @param result - Parsed original result, if any.
 * @returns State with empty letter boxes (see `fitAnagramState`).
 */
function stateOf(
  original: Readonly<LegacyAnagramState>,
  finished: boolean,
  result: z.infer<typeof legacyAnagramResultSchema> | null,
): AnagramState {
  return {
    a: sourceOf(original, "a"),
    b: sourceOf(original, "b"),
    checks: Math.trunc(original.checks ?? 0),
    clueRevealed: original.clueRevealed === true,
    final: [],
    finished,
    pool: [],
    revealedFinal: indicesOf(original.revealedFinal),
    score: round1(finished ? (result?.score ?? original.score ?? MAX_SCORE) : (original.score ?? MAX_SCORE)),
    won: finished ? (result?.won ?? original.won === true) : false,
    wrongGuesses: Math.trunc(original.guesses ?? 0),
  };
}

/**
 * Builds the adapter of one of the two anagram games; they differ only in id and marks texts.
 *
 * @param game - Game id in this app.
 * @param legacyId - `GAME.id` of the original app.
 * @returns The adapter.
 */
export function anagramAdapter(game: string, legacyId: string): LegacyAdapter {
  return {
    game,
    legacyId,
    toEntry: (record) => {
      const parsedState = legacyAnagramStateSchema.safeParse(record.state);
      const parsedResult = legacyAnagramResultSchema.safeParse(record.result);
      const result = parsedResult.success ? parsedResult.data : null;
      if (!parsedState.success && !(record.finished === true && result?.score !== undefined)) {
        return null;
      }
      const original = parsedState.success ? parsedState.data : {};
      // The original finishes a day whose snapshot is finished on mount, even if the record is not.
      const finished = record.finished === true || original.finished === true;
      const state = stateOf(original, finished, result);
      return {
        finished,
        state,
        summary: finished ? `${String(state.score)}/${String(MAX_SCORE)}` : "",
      };
    },
    toLegacy: (state, finished, result) => {
      const parsed = anagramStateSchema.safeParse(state);
      if (!parsed.success) {
        return null;
      }
      const { a, b } = parsed.data;
      return {
        result: finished ? result : null,
        state: {
          checks: parsed.data.checks,
          clueRevealed: parsed.data.clueRevealed,
          finished: parsed.data.finished,
          fullReveal: { a: a.fullReveal, b: b.fullReveal },
          guesses: parsed.data.wrongGuesses,
          revealedFinal: flagsOf(parsed.data.revealedFinal, parsed.data.final.length),
          revealedLetters: {
            a: flagsOf(a.revealed, a.typed.length),
            b: flagsOf(b.revealed, b.typed.length),
          },
          score: parsed.data.score,
          spentOn: { a: a.spent, b: b.spent },
          started: true,
          won: parsed.data.won,
        },
      };
    },
  };
}

/**
 * What the original `onfinish` hands over for a finished state (`engine.result()`), without `ms`.
 *
 * @param state - Finished state.
 * @param texts - Marks texts of the game.
 * @returns `{ won, score, max, marks }`.
 */
export function anagramResult(
  state: Readonly<AnagramState>,
  texts: Readonly<AnagramLegacyTexts>,
): LegacyJson {
  return {
    marks: anagramMarks(state, texts.clean, texts.lost),
    max: MAX_SCORE,
    score: Math.max(0, round1(state.score)),
    won: state.won,
  };
}
