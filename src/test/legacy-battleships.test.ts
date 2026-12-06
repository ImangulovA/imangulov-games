import { describe, expect, it } from "vitest";
import { z } from "zod";

import { fleetStateSchema } from "@/lib/games/battleships";
import type { FleetDay } from "@/lib/games/battleships";
import { battleshipsLegacy, battleshipsLegacyResult } from "@/lib/legacy/battleships";
import type { LegacyRecord } from "@/lib/legacy/storage";

const day: FleetDay = {
  colClues: [1, 0, 1],
  cols: 3,
  fleet: [2, 1],
  givens: [],
  rowClues: [2, 0, 1],
  rows: 3,
  solution: [
    [0, 0],
    [0, 1],
    [2, 2],
  ],
  tier: "easy",
};

const unfinished: LegacyRecord = {
  elapsedMs: 1200,
  finished: false,
  startedAt: 1,
  state: {
    done: false,
    hintShip: ["2,2"],
    hintWater: ["1,1"],
    hintsUsed: [1],
    ship: ["0,0"],
    water: ["1,0"],
  },
};
const finished: LegacyRecord = {
  finished: true,
  finishedAt: 5,
  result: { fleet: [2, 1], hintsUsed: [], ms: 9000, score: 50, size: "3×3", tier: "easy", won: true },
  state: { done: true, hintShip: [], hintWater: [], hintsUsed: [], ship: ["0,0", "0,1", "2,2"], water: [] },
};
const old: LegacyRecord = { finished: false, state: { ship: ["0,0"], water: [] } };

const legacyBlobs = z.object({
  result: z.json(),
  state: z.object({
    done: z.boolean(),
    hintShip: z.array(z.string()),
    hintWater: z.array(z.string()),
    hintsUsed: z.array(z.number()),
    ship: z.array(z.string()),
    water: z.array(z.string()),
  }),
});

describe("battleships legacy adapter", () => {
  it("reads an unfinished day, folding hint cells into marks", () => {
    const entry = battleshipsLegacy.toEntry(unfinished);
    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    const state = fleetStateSchema.parse(entry?.state);
    expect(state).toEqual({ done: false, ship: ["0,0", "2,2"], water: ["1,0", "1,1"] });
  });

  it("reads a finished day", () => {
    const entry = battleshipsLegacy.toEntry(finished);
    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("✓");
    expect(fleetStateSchema.parse(entry?.state).done).toBe(true);
  });

  it("reads an old save without newer fields", () => {
    const entry = battleshipsLegacy.toEntry(old);
    expect(fleetStateSchema.parse(entry?.state)).toEqual({ done: false, ship: ["0,0"], water: [] });
  });

  it("returns null for an unreadable state", () => {
    expect(battleshipsLegacy.toEntry({ state: { ship: 3 } })).toBeNull();
  });

  it("round-trips the fields the original reads", () => {
    const entry = battleshipsLegacy.toEntry(finished);
    const result = battleshipsLegacyResult(fleetStateSchema.parse(entry?.state), day);
    const blobs = legacyBlobs.parse(battleshipsLegacy.toLegacy(entry?.state ?? null, true, result));
    expect(blobs.state.done).toBe(true);
    expect(blobs.state.ship).toEqual(["0,0", "0,1", "2,2"]);
    expect(blobs.result).toEqual(result);
    const open = battleshipsLegacy.toEntry(unfinished);
    const back = legacyBlobs.parse(battleshipsLegacy.toLegacy(open?.state ?? null, false, null));
    expect(back.result).toBeNull();
    expect(back.state.water).toEqual(["1,0", "1,1"]);
  });

  it("builds the original result", () => {
    const result = battleshipsLegacyResult({ done: true, ship: [], water: [] }, day);
    expect(result).toEqual({
      fleet: [2, 1],
      hintsUsed: [],
      score: 50,
      size: "3×3",
      tier: "easy",
      won: true,
    });
  });
});
