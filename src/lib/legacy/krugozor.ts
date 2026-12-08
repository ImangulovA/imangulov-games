import { z } from "zod";

import { correctCount, HEARTS, krugozorStateSchema, orbsOf, WIN_ORBS } from "@/lib/games/krugozor";
import type { KrugozorDay, KrugozorState, QuizState } from "@/lib/games/krugozor";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

const PAIR_MARK = /^x(\d+)-(\d+)$/u;
const CARD_MARK = /^c(\d+)$/u;

/** A mark the original keeps per answer: `{ c }` (right), `{ lost }` (hearts gone) or `{ free }` (not scored). */
const markSchema = z.looseObject({ lost: z.number().optional() });

/** A wrong typed answer: the text plus the mark spread into it (`GameComponent.svelte` `submit`). */
const guessSchema = z.looseObject({ g: z.string(), lost: z.number().optional() });

/**
 * One quiz as the original `GameComponent.svelte` keeps it. Saves made before marks and guesses existed
 * lack them (the original fills them with `??= {}`), so they default to empty here too.
 */
const oldQuizSchema = z.looseObject({
  done: z.boolean().default(false),
  free: z.boolean().default(false),
  freeEnd: z.boolean().default(false),
  gaveUp: z.boolean().default(false),
  guesses: z.record(z.string(), z.array(guessSchema)).default({}),
  hearts: z.number(),
  marks: z.record(z.string(), markSchema).default({}),
  ok: z.record(z.string(), z.boolean()).default({}),
  scored: z.number().nullish(),
});

/** The resume blob the original hands to `onprogress`: `{ open, ps }`. */
const oldStateSchema = z.looseObject({ ps: z.array(oldQuizSchema).min(1) });

/** The result blob of `onfinish`: `{ orbs, per, won, mistakes }` (plus `ms`; this app adds `hearts`, `correct`). */
const oldResultSchema = z.looseObject({ orbs: z.number() });

function quizFromLegacy(old: Readonly<z.infer<typeof oldQuizSchema>>): QuizState {
  const lost: Record<string, number> = {};
  const wrongPairs: Array<string> = [];
  for (const [key, mark] of Object.entries(old.marks)) {
    const pair = PAIR_MARK.exec(key);
    const card = CARD_MARK.exec(key);
    if (pair !== null) {
      wrongPairs.push(`${pair[1] ?? ""}-${pair[2] ?? ""}`);
      if (mark.lost !== undefined) {
        lost[`p${pair[1] ?? ""}-${pair[2] ?? ""}`] = mark.lost;
      }
    } else if (card !== null && mark.lost !== undefined) {
      lost[`c${card[1] ?? ""}`] = mark.lost;
    }
  }
  const guesses: Record<string, Array<string>> = {};
  for (const [index, tried] of Object.entries(old.guesses)) {
    guesses[index] = tried.map((each) => each.g);
    for (const each of tried) {
      if (each.lost !== undefined) {
        lost[`g${index}:${each.g}`] = each.lost;
      }
    }
  }
  const right = Object.values(old.ok).filter(Boolean).length;
  let scored: number | null = old.scored ?? null;
  if (scored === null && old.free) {
    scored = right;
  }
  return {
    done: old.done,
    freeEnd: old.freeEnd,
    gaveUp: old.gaveUp,
    guesses,
    hearts: old.hearts,
    lost,
    ok: old.ok,
    scored,
    wrongPairs,
  };
}

function quizToLegacy(state: Readonly<QuizState>): LegacyJson {
  const marks: Record<string, LegacyJson> = {};
  const free = state.scored !== null;
  const rights = Object.entries(state.ok)
    .filter(([, right]) => right)
    .map(([key]) => key)
    .toSorted((a, b) => Number(a) - Number(b));
  rights.forEach((key, rank) => {
    // The order of answers is not kept: ranks follow the item index; answers past the frozen score count as free play.
    const mark: LegacyJson =
      state.scored !== null && rank >= state.scored ? { free: true, good: true } : { c: rank + 1 };
    // The new state does not know the quiz kind: give the answer every mark key the original may read.
    marks[`p${key}`] = mark;
    marks[`c${key}`] = mark;
    marks[`i${key}`] = mark;
  });
  for (const [key, right] of Object.entries(state.ok)) {
    if (!right) {
      const hearts = state.lost[`c${key}`];
      marks[`c${key}`] = hearts === undefined ? { free: true } : { lost: hearts };
    }
  }
  for (const pair of state.wrongPairs) {
    const hearts = state.lost[`p${pair}`];
    marks[`x${pair}`] = hearts === undefined ? { free: true } : { lost: hearts };
  }
  const guesses: Record<string, LegacyJson> = {};
  const tries: Record<string, LegacyJson> = {};
  for (const [index, tried] of Object.entries(state.guesses)) {
    tries[index] = tried.length;
    guesses[index] = tried.map((guess) => {
      const hearts = state.lost[`g${index}:${guess}`];
      return hearts === undefined ? { free: true, g: guess } : { g: guess, lost: hearts };
    });
  }
  return {
    done: state.done,
    gaveUp: state.gaveUp,
    guesses,
    hearts: state.hearts,
    marks,
    ok: state.ok,
    tries,
    free,
    freeEnd: state.freeEnd,
    scored: state.scored,
  };
}

/**
 * The result blob the original `onfinish` produces for a finished day (without `ms`), plus the tie-breakers of
 * the daily table: hearts kept and scored right answers, summed over the quizzes.
 *
 * @param state - Finished state of this app.
 * @param day - The day the state belongs to.
 * @returns `{ orbs, per, won, mistakes }` as in `GameComponent.svelte` `save()`, plus `hearts` and `correct`.
 */
export function krugozorLegacyResult(state: Readonly<KrugozorState>, day: Readonly<KrugozorDay>): LegacyJson {
  const per = day.puzzles.map((quiz, index) => {
    const quizState = state.quizzes[index];
    return quizState === undefined ? 0 : orbsOf(quiz, quizState);
  });
  const orbs = per.reduce((sum, each) => sum + each, 0);
  const mistakes = state.quizzes.reduce((sum, each) => sum + (HEARTS - each.hearts), 0);
  const hearts = state.quizzes.reduce((sum, each) => sum + Math.max(0, each.hearts), 0);
  const correct = state.quizzes.reduce((sum, each) => sum + (each.scored ?? correctCount(each)), 0);
  return { correct, hearts, mistakes, orbs, per, won: orbs >= WIN_ORBS };
}

/**
 * krugozor: days of the original app (`GAME.id` `krugozor-ru`), source `GameComponent.svelte` and `logic.js`.
 */
export const krugozorLegacy: LegacyAdapter = {
  game: "krugozor",
  legacyId: "krugozor-ru",
  toEntry: (record) => {
    const parsed = oldStateSchema.safeParse(record.state);
    if (!parsed.success) {
      return null;
    }
    const state: KrugozorState = { quizzes: parsed.data.ps.map((each) => quizFromLegacy(each)) };
    if (record.finished !== true) {
      return { finished: false, state, summary: "" };
    }
    const result = oldResultSchema.safeParse(record.result);
    if (!result.success) {
      return null;
    }
    return { finished: true, state, summary: `${String(result.data.orbs)}/12` };
  },
  toLegacy: (state, finished, result) => {
    const parsed = krugozorStateSchema.safeParse(state);
    if (!parsed.success) {
      return null;
    }
    return {
      result: finished ? result : null,
      state: { open: null, ps: parsed.data.quizzes.map((each) => quizToLegacy(each)) },
    };
  },
};
