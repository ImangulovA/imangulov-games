import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  acrosticDaySchema,
  acrosticStateSchema,
  guess,
  giveUp,
  isComplete,
  newAcrosticState,
  revealClue,
} from "@/lib/games/acrostic";
import { akrosstihLegacy, akrosstihLegacyResult } from "@/lib/legacy/akrosstih";
import type { LegacyRecord } from "@/lib/legacy/storage";

const DAY = acrosticDaySchema.parse({
  clues: [
    { answer: "КОТ", cells: [1, 2, 3], clue: "Мурлыка" },
    { answer: "ДОМ", cells: [4, 5, 6], clue: "Жильё" },
  ],
  fact: "Кот дом",
  key: "КД",
});

const resultSchema = z.object({
  entries: z.array(z.string()),
  gaveUp: z.boolean(),
  how: z.array(z.string()),
  knownBeforeGiveUp: z.number().nullable(),
  letters: z.number(),
  reveals: z.object({ letters: z.number(), words: z.number() }),
  words: z.number(),
});
const legacyStateSchema = z.object({
  entries: z.array(z.string()),
  gaveUp: z.boolean(),
  known: z.array(z.boolean()),
  solved: z.boolean(),
  solvedClues: z.array(z.boolean()),
});

const unfinished: LegacyRecord = {
  finished: false,
  started: true,
  state: {
    entries: ["", "К", "О", "Т", "", "", ""],
    gaveUp: false,
    guesses: 1,
    how: ["answer", ""],
    known: [false, true, true, true, false, false, false],
    misses: 2,
    solved: false,
    solvedClues: [true, false],
  },
};
const finishedRecord: LegacyRecord = {
  finished: true,
  state: {
    entries: ["", "К", "О", "Т", "Д", "О", "М"],
    gaveUp: false,
    guesses: 2,
    how: ["answer", "text"],
    known: [false, true, true, true, true, true, true],
    misses: 0,
    solved: true,
    solvedClues: [true, true],
  },
};
const oldSave: LegacyRecord = { finished: false, state: { entries: ["", "", "", "", "", "", ""] } };

describe("akrosstih legacy adapter", () => {
  it("reads an unfinished day", () => {
    const entry = akrosstihLegacy.toEntry(unfinished);
    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    expect(acrosticStateSchema.parse(entry?.state)).toEqual({
      gaveUp: false,
      guesses: 1,
      hinted: [],
      how: ["answer", ""],
      known: [1, 2, 3],
      knownBeforeGiveUp: null,
      misses: 2,
      order: [],
    });
  });

  it("reads a finished day with the summary the component saves", () => {
    const entry = akrosstihLegacy.toEntry(finishedRecord);
    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("решён");
    const state = acrosticStateSchema.parse(entry?.state);
    expect(isComplete(DAY, state)).toBe(true);
  });

  it("reads a given-up day", () => {
    const entry = akrosstihLegacy.toEntry({
      ...finishedRecord,
      state: {
        entries: ["", "К", "О", "Т", "Д", "О", "М"],
        gaveUp: true,
        known: [false, true, true, true, true, true, true],
        solved: true,
      },
    });
    expect(entry?.summary).toBe("ответы открыты");
  });

  it("reads an old save lacking newer fields", () => {
    const entry = akrosstihLegacy.toEntry(oldSave);
    expect(acrosticStateSchema.parse(entry?.state)).toEqual(newAcrosticState());
    expect(entry?.finished).toBe(false);
  });

  it("leaves an unreadable record alone", () => {
    expect(akrosstihLegacy.toEntry({ state: null })).toBeNull();
  });

  it("builds the result of a solved day", () => {
    let state = newAcrosticState();
    state = guess(DAY, state, "кот", true).state;
    state = guess(DAY, state, "дом", true).state;
    const result = resultSchema.parse(akrosstihLegacyResult(state, DAY));
    expect(result).toEqual({
      entries: ["", "К", "О", "Т", "Д", "О", "М"],
      gaveUp: false,
      how: ["answer", "answer"],
      knownBeforeGiveUp: null,
      letters: 6,
      reveals: { letters: 0, words: 0 },
      words: 2,
    });
  });

  it("records the hints of a day solved with help", () => {
    let state = revealClue(DAY, newAcrosticState(), 0);
    state = guess(DAY, state, "дом", true).state;
    expect(akrosstihLegacyResult(state, DAY)).toMatchObject({
      helped: { "0": true },
      hints: 3,
      how: ["help", "answer"],
      reveals: { letters: 3, words: 0 },
    });
  });

  it("builds the result of a given-up day", () => {
    const result = resultSchema.parse(akrosstihLegacyResult(giveUp(DAY, newAcrosticState()), DAY));
    expect(result.gaveUp).toBe(true);
    expect(result.how).toEqual(["gave", "gave"]);
    expect(result.knownBeforeGiveUp).toBe(0);
  });

  it("round-trips a finished day into a state the original resumes", () => {
    const entry = akrosstihLegacy.toEntry(finishedRecord);
    const state = acrosticStateSchema.parse(entry?.state);
    const result = akrosstihLegacyResult(state, DAY);
    const blobs = akrosstihLegacy.toLegacy(state, true, result);
    const old = legacyStateSchema.parse(blobs?.state);
    expect(old.solved).toBe(true);
    expect(old.gaveUp).toBe(false);
    expect(old.entries).toEqual(["", "К", "О", "Т", "Д", "О", "М"]);
    expect(old.known).toEqual([false, true, true, true, true, true, true]);
    expect(old.solvedClues).toEqual([true, true]);
    expect(blobs?.result).toEqual(result);
  });

  it("writes nothing for an unfinished day or a missing result", () => {
    const state = { ...newAcrosticState(), known: [1] };
    expect(akrosstihLegacy.toLegacy(state, false, null)).toBeNull();
    expect(akrosstihLegacy.toLegacy(state, true, null)).toBeNull();
  });
});
