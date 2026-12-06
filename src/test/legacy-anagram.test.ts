import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  anagramStateSchema,
  checkSource,
  fitAnagramState,
  giveUp,
  newAnagramState,
  revealClue,
  revealSourceLetter,
  revealSourceWord,
  submitFinal,
} from "@/lib/games/anagram";
import type { AnagramDay } from "@/lib/games/anagram";
import { anagramDailyLegacy, anagramDailyLegacyResult } from "@/lib/legacy/anagram-daily";
import { anagrammaLegacy, anagrammaLegacyResult } from "@/lib/legacy/anagramma";
import { legacyAnagramStateSchema } from "@/lib/legacy/anagram-shared";
import type { LegacyRecord } from "@/lib/legacy/storage";

const RU_DAY: AnagramDay = {
  a: { clue: "", word: "СОЛЬ" },
  b: { clue: "", word: "ТЕНИ" },
  c: { clue: "", word: "НОСИТЕЛЬ" },
  difficulty: 1,
};
const EN_DAY: AnagramDay = {
  a: { clue: "", word: "LISTEN" },
  accept: ["SILENTARE", "ENLISTARE"],
  b: { clue: "", word: "ARE" },
  c: { clue: "", word: "SILENTARE" },
  difficulty: 2,
};

/** Unfinished day as ru-anagram-daily saves it: one letter of A, the clue of C, one check. */
const UNFINISHED: LegacyRecord = {
  elapsedMs: 5000,
  finished: false,
  live: true,
  started: true,
  startedAt: 1000,
  state: {
    checks: 1,
    clueRevealed: true,
    finished: false,
    fullReveal: { a: false, b: false },
    guesses: 0,
    revealedFinal: [],
    revealedLetters: { a: [true], b: [] },
    score: 14.5,
    spentOn: { a: 1, b: 0 },
    started: true,
    won: false,
  },
  updatedAt: 2000,
};

const FINISHED: LegacyRecord = {
  finished: true,
  finishedAt: 9000,
  result: { marks: "🟨 🔍", max: 20, ms: 4000, score: 15.5, won: true },
  started: true,
  startedAt: 1000,
  state: {
    checks: 1,
    clueRevealed: false,
    finished: true,
    fullReveal: { a: true, b: false },
    guesses: 0,
    revealedFinal: [],
    revealedLetters: { a: [true, true, true, true], b: [] },
    score: 15.5,
    spentOn: { a: 4, b: 0 },
    started: true,
    won: true,
  },
};

/** An old save without `checks`, `guesses`, `spentOn` and `clueRevealed`. */
const OLD: LegacyRecord = {
  finished: false,
  started: true,
  state: { revealedLetters: { a: [true, true] }, revealedFinal: [true], score: 17 },
};

const flags = z.array(z.boolean());
const legacyOut = z.object({
  checks: z.number(),
  clueRevealed: z.boolean(),
  fullReveal: z.object({ a: z.boolean(), b: z.boolean() }),
  guesses: z.number(),
  revealedFinal: flags,
  revealedLetters: z.object({ a: flags, b: flags }),
  score: z.number(),
  spentOn: z.object({ a: z.number(), b: z.number() }),
});

describe("anagram legacy adapters", () => {
  it("keeps the ids", () => {
    expect([anagrammaLegacy.game, anagrammaLegacy.legacyId]).toEqual(["anagramma", "ruanagram"]);
    expect([anagramDailyLegacy.game, anagramDailyLegacy.legacyId]).toEqual([
      "anagram-daily",
      "anagram",
    ]);
  });

  it("reads an unfinished day and fills the opened letters once the day is known", () => {
    const entry = anagrammaLegacy.toEntry(UNFINISHED);
    const parsed = anagramStateSchema.parse(entry?.state);
    const fitted = fitAnagramState(parsed, RU_DAY);

    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    expect(parsed.score).toBe(14.5);
    expect(parsed.checks).toBe(1);
    expect(parsed.clueRevealed).toBe(true);
    expect(fitted.a.typed).toEqual(["С", "", "", ""]);
    expect(fitted.b.typed).toEqual(["", "", "", ""]);
    expect(fitted.final).toHaveLength(8);
    expect(fitted.pool).toEqual(["С"]);
    expect(fitAnagramState(fitted, RU_DAY)).toBe(fitted);
  });

  it("reads a finished day with the score summary", () => {
    const entry = anagramDailyLegacy.toEntry(FINISHED);
    const parsed = anagramStateSchema.parse(entry?.state);

    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("15.5/20");
    expect(parsed.won).toBe(true);
    expect(fitAnagramState(parsed, EN_DAY).a.typed.join("")).toBe("LISTEN");
  });

  it("reads an old save lacking newer fields", () => {
    const entry = anagrammaLegacy.toEntry(OLD);
    const parsed = anagramStateSchema.parse(entry?.state);

    expect(parsed.checks).toBe(0);
    expect(parsed.wrongGuesses).toBe(0);
    expect(parsed.a.revealed).toEqual([0, 1]);
    expect(parsed.revealedFinal).toEqual([0]);
    expect(fitAnagramState(parsed, RU_DAY).final[0]).toBe("Н");
  });

  it("finishes a day whose snapshot is finished although the record is not", () => {
    const record: LegacyRecord = { ...FINISHED, finished: false };
    const entry = anagramDailyLegacy.toEntry(record);

    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("15.5/20");
  });

  it("returns null for an unreadable record", () => {
    expect(anagrammaLegacy.toEntry({ started: true, state: "x" })).toBeNull();
  });

  it("keeps what the original reads on the way back", () => {
    const entry = anagrammaLegacy.toEntry(UNFINISHED);
    const fitted = fitAnagramState(anagramStateSchema.parse(entry?.state), RU_DAY);
    const blobs = anagrammaLegacy.toLegacy(fitted, false, null);
    const out = legacyOut.parse(blobs?.state);

    expect(blobs?.result).toBeNull();
    expect(out.score).toBe(14.5);
    expect(out.checks).toBe(1);
    expect(out.clueRevealed).toBe(true);
    expect(out.revealedLetters.a).toEqual([true, false, false, false]);
    expect(out.spentOn.a).toBe(1);
    expect(legacyAnagramStateSchema.safeParse(blobs?.state).success).toBe(true);
  });

  it("writes a played day in the original shape and gives the result back", () => {
    let state = newAnagramState(EN_DAY);
    state = revealSourceLetter(state, EN_DAY, "a");
    state = revealSourceWord(state, EN_DAY, "b");
    state = revealClue(checkSource(state, EN_DAY, "a"));
    const blobs = anagramDailyLegacy.toLegacy(state, false, null);
    const out = legacyOut.parse(blobs?.state);

    expect(out.fullReveal).toEqual({ a: false, b: true });
    expect(out.revealedLetters.b).toEqual([true, true, true]);
    expect(out.spentOn).toEqual({ a: 1, b: 4 });
    expect(out.score).toBe(state.score);

    const typed = { ...state, final: Array.from("SILENTARE") };
    const won = submitFinal(typed, EN_DAY);
    const result = anagramDailyLegacyResult(won, EN_DAY);
    const done = anagramDailyLegacy.toLegacy(won, true, result);

    expect(done?.result).toEqual(result);
    expect(won.won).toBe(true);
  });

  it("builds the original result of a finished state", () => {
    let state = revealSourceWord(newAnagramState(RU_DAY), RU_DAY, "a");
    state = checkSource(state, RU_DAY, "b");
    const won = submitFinal({ ...state, final: Array.from("НОСИТЕЛЬ") }, RU_DAY);

    expect(anagrammaLegacyResult(won, RU_DAY)).toEqual({
      marks: "🟨 🔍",
      max: 20,
      score: 15.5,
      won: true,
    });
    expect(
      anagrammaLegacyResult(submitFinal({ ...newAnagramState(RU_DAY), final: Array.from("НОСИТЕЛЬ") }, RU_DAY), RU_DAY),
    ).toEqual({ marks: "⭐ без подсказок", max: 20, score: 20, won: true });
    expect(anagramDailyLegacyResult(giveUp(newAnagramState(EN_DAY)), EN_DAY)).toEqual({
      marks: "💀",
      max: 20,
      score: 0,
      won: false,
    });
  });
});
