import { z } from "zod";

import { acrosticStateSchema, parseFact } from "@/lib/games/acrostic";
import type { AcrosticDay, AcrosticState } from "@/lib/games/acrostic";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

/**
 * The original resume blob (`app/src/lib/game/engine.js` `freshState`, restored by `restoreState` with
 * `Object.assign`, so every field but `entries` may be missing in an old save).
 * Index 0 of `entries` and `known` is unused: cell n lives at index n.
 */
const oldStateSchema = z.looseObject({
  entries: z.array(z.string()),
  gaveUp: z.boolean().default(false),
  guesses: z.number().default(0),
  how: z.array(z.string()).default([]),
  known: z.array(z.boolean()).default([]),
  knownBeforeGiveUp: z.number().nullable().default(null),
  misses: z.number().default(0),
  solved: z.boolean().default(false),
});

/**
 * The original `onfinish` blob (`GameComponent.svelte` `emitFinish`), plus `entries`: the fact letters by
 * cell, which this app adds so the original grid shows the letters of a day finished here.
 */
const oldResultSchema = z.looseObject({
  entries: z.array(z.string()).optional(),
  gaveUp: z.boolean().default(false),
  how: z.array(z.string()).default([]),
  knownBeforeGiveUp: z.number().nullable().default(null),
  letters: z.number().default(0),
  reveals: z
    .object({ letters: z.number().default(0), words: z.number().default(0) })
    .default({ letters: 0, words: 0 }),
  words: z.number().default(0),
});

/**
 * Builds the original `onfinish` blob of a finished day (without `ms`), plus the `entries` letters.
 * Per-clue marks come from this app's `how`; a clue without one (a day begun before marks existed) counts as typed.
 *
 * @param state - Finished state of this app.
 * @param day - The puzzle.
 * @returns The result blob.
 */
export function akrosstihLegacyResult(
  state: Readonly<AcrosticState>,
  day: Readonly<AcrosticDay>,
): LegacyJson {
  const entries = [""];
  for (const word of parseFact(day.fact)) {
    for (const token of word) {
      if (token.kind === "cell") {
        entries[token.cell] = token.letter;
      }
    }
  }
  const letters = day.clues.reduce((sum, clue) => sum + clue.cells.length, 0);
  return {
    entries,
    gaveUp: state.gaveUp,
    how: day.clues.map((_clue, index) => {
      const mark = state.how[index] ?? "";
      return mark === "" ? "answer" : mark;
    }),
    helped: Object.fromEntries(
      day.clues.flatMap((clue, index) =>
        clue.cells.some((cell) => state.hinted.includes(cell)) ? [[String(index), true]] : [],
      ),
    ),
    // Hints of this app: one per letter opened, +1 minute each (`src/lib/results/games.ts`).
    hints: state.hinted.length,
    knownBeforeGiveUp: state.gaveUp ? (state.knownBeforeGiveUp ?? 0) : null,
    letters,
    order: state.order,
    reveals: { letters: state.hinted.length, words: 0 },
    won: !state.gaveUp,
    words: day.clues.length,
  };
}

/**
 * akrosstih: days of the original app (`GAME.id` `acrostic-ru`). The original keeps a per-cell grid;
 * this app keeps the list of open cells. An unfinished day is read but not written back: the original
 * needs the grid size, which only the puzzle knows.
 */
export const akrosstihLegacy: LegacyAdapter = {
  game: "akrosstih",
  legacyId: "acrostic-ru",
  toEntry: (record) => {
    const parsed = oldStateSchema.safeParse(record.state);
    if (!parsed.success) {
      return null;
    }
    const old = parsed.data;
    const known: Array<number> = [];
    old.known.forEach((open, cell) => {
      if (open && cell > 0) {
        known.push(cell);
      }
    });
    const finished = record.finished === true || old.solved;
    const state: AcrosticState = {
      gaveUp: old.gaveUp,
      guesses: Math.trunc(old.guesses),
      hinted: [],
      how: old.how,
      known,
      knownBeforeGiveUp: old.knownBeforeGiveUp === null ? null : Math.trunc(old.knownBeforeGiveUp),
      misses: Math.trunc(old.misses),
      order: [],
    };
    let summary = "";
    if (finished) {
      summary = old.gaveUp ? "ответы открыты" : "решён";
    }
    return { finished, state, summary };
  },
  toLegacy: (state, finished, result) => {
    const parsedState = acrosticStateSchema.safeParse(state);
    const parsedResult = oldResultSchema.safeParse(result);
    if (!finished || !parsedState.success || !parsedResult.success) {
      return null;
    }
    const news = parsedState.data;
    const done = parsedResult.data;
    const entries = done.entries ?? [];
    const cells = Math.max(done.letters, entries.length - 1);
    const blank = Array.from({ length: cells + 1 }, (_, cell) => entries[cell] ?? "");
    return {
      result,
      state: {
        entries: blank,
        gaveUp: news.gaveUp,
        guesses: news.guesses,
        helped: {},
        how: done.how,
        known: blank.map((_, cell) => cell > 0),
        knownBeforeGiveUp: done.knownBeforeGiveUp,
        keySolved: false,
        misses: news.misses,
        reveals: done.reveals,
        solvedClues: Array.from({ length: done.words }, () => true),
        solved: true,
      },
    };
  },
};
