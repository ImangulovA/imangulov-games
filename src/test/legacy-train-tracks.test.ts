import { describe, expect, it } from "vitest";
import { z } from "zod";

import { newTrackState, trackDaySchema, trackStateSchema } from "@/lib/games/train-tracks";
import { trainTracksLegacy, trainTracksLegacyResult } from "@/lib/legacy/train-tracks";
import type { LegacyRecord } from "@/lib/legacy/storage";

const DAY = trackDaySchema.parse({
  colClues: [1, 2, 1],
  cols: 3,
  exits: [
    [0, 0, "W"],
    [2, 2, "E"],
  ],
  givens: [[0, 0, "WE"]],
  rowClues: [2, 1, 2],
  rows: 3,
  solution: [
    [0, 0, "WE"],
    [0, 1, "WS"],
    [1, 1, "NS"],
    [2, 1, "NE"],
    [2, 2, "WE"],
  ],
  tier: "easy",
});

const oldResult = z.object({
  size: z.string(),
  tier: z.string(),
  track: z.number(),
  won: z.boolean(),
});
const oldState = z.object({
  blocked: z.array(z.string()),
  done: z.boolean(),
  edges: z.array(z.string()),
});

const unfinished: LegacyRecord = {
  elapsedMs: 5000,
  finished: false,
  started: true,
  state: { blocked: ["2,0"], done: false, edges: ["H,0,0", "H,0,1"] },
};
const finished: LegacyRecord = {
  elapsedMs: 9000,
  finished: true,
  result: { ms: 9000, size: "3×3", tier: "easy", track: 5, won: true },
  started: true,
  state: { blocked: [], done: true, edges: ["H,0,0", "V,0,1", "V,1,1"] },
};
const old: LegacyRecord = { finished: false, started: true, state: { edges: ["H,0,0"] } };

describe("train-tracks legacy adapter", () => {
  it("reads an unfinished day", () => {
    const entry = trainTracksLegacy.toEntry(unfinished);
    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    expect(trackStateSchema.parse(entry?.state).edges).toEqual(["H,0,0", "H,0,1"]);
  });

  it("reads a finished day with the new summary", () => {
    const entry = trainTracksLegacy.toEntry(finished);
    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("✓");
    expect(trackStateSchema.parse(entry?.state).done).toBe(true);
  });

  it("fills in what an old save lacks", () => {
    const entry = trainTracksLegacy.toEntry(old);
    expect(trackStateSchema.parse(entry?.state)).toEqual({
      blocked: [],
      done: false,
      edges: ["H,0,0"],
    });
  });

  it("skips an untouched or unreadable record", () => {
    expect(trainTracksLegacy.toEntry({ started: true })).toBeNull();
    expect(trainTracksLegacy.toEntry({ finished: false, state: "x" })).toBeNull();
  });

  it("round-trips the fields the original reads", () => {
    const entry = trainTracksLegacy.toEntry(unfinished);
    const blobs = trainTracksLegacy.toLegacy(entry?.state ?? null, false, null);
    expect(oldState.parse(blobs?.state)).toEqual(unfinished.state);
    expect(blobs?.result).toBeNull();
  });

  it("passes the result through when finished", () => {
    const entry = trainTracksLegacy.toEntry(finished);
    const result = trainTracksLegacyResult(trackStateSchema.parse(entry?.state), DAY);
    const blobs = trainTracksLegacy.toLegacy(entry?.state ?? null, true, result);
    expect(blobs?.result).toEqual(result);
    expect(oldState.parse(blobs?.state).done).toBe(true);
  });

  it("builds the original result", () => {
    const state = { ...newTrackState(DAY), done: true };
    expect(oldResult.parse(trainTracksLegacyResult(state, DAY))).toEqual({
      size: "3×3",
      tier: "easy",
      track: 5,
      won: true,
    });
  });

  it("refuses an unreadable new state", () => {
    expect(trainTracksLegacy.toLegacy({ edges: 3 }, false, null)).toBeNull();
  });
});
