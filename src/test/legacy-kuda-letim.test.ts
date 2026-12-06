import { describe, expect, it } from "vitest";
import { z } from "zod";

import { flightsStateSchema, replay } from "@/lib/games/flights";
import type { City, FlightsState } from "@/lib/games/flights";
import { kudaLetimLegacy, kudaLetimLegacyResult } from "@/lib/legacy/kuda-letim";
import type { LegacyRecord } from "@/lib/legacy/storage";

function city(idx: number, name: string, lat: number, lon: number): City {
  return { country: "Страна", idx, keys: [], lat, lon, name, old: [] };
}

const CITIES: Array<City> = [
  city(0, "Москва", 55.75, 37.62),
  city(1, "Париж", 48.85, 2.35),
  city(2, "Рим", 41.9, 12.5),
  city(3, "Лондон", 51.5, -0.12),
];

const oldStateOut = z.object({ events: z.array(z.object({ g: z.number().optional(), h: z.number().optional() })) });
const oldResultOut = z.object({
  dists: z.array(z.number()),
  flights: z.number(),
  gaveUp: z.boolean(),
  hints: z.number(),
  km: z.number(),
  moves: z.number(),
  mystery: z.string(),
  won: z.boolean(),
});

const unfinished: LegacyRecord = {
  finished: false,
  started: true,
  state: { events: [{ g: 1 }, { h: 1 }, { g: 2 }] },
};
const finishedWon: LegacyRecord = {
  finished: true,
  result: { country: "Страна", dists: [2000, 0], flights: 2, gaveUp: false, hints: 0, km: 100, mystery: "Москва", ms: 5, moves: 2, won: true },
  state: { events: [{ g: 1 }, { g: 0 }] },
};
const finishedGaveUp: LegacyRecord = {
  finished: true,
  result: { flights: 1, gaveUp: true, won: false },
  state: { events: [{ g: 1 }] },
};
/** Old save with neither `events` nor result extras. */
const oldBare: LegacyRecord = { finished: false, state: {} };

describe("kuda-letim legacy adapter", () => {
  it("reads an unfinished day", () => {
    const entry = kudaLetimLegacy.toEntry(unfinished);
    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    const state = flightsStateSchema.parse(entry?.state);
    expect(state).toEqual({ events: [{ fly: 1 }, { hint: true }, { fly: 2 }], gaveUp: false });
  });

  it("reads a finished win and a give-up", () => {
    const won = kudaLetimLegacy.toEntry(finishedWon);
    expect(won?.finished).toBe(true);
    expect(won?.summary).toBe("2/15");
    expect(flightsStateSchema.safeParse(won?.state).success).toBe(true);
    const gaveUp = kudaLetimLegacy.toEntry(finishedGaveUp);
    expect(gaveUp?.summary).toBe("не найден");
    expect(flightsStateSchema.parse(gaveUp?.state).gaveUp).toBe(true);
  });

  it("reads an old save lacking events, and refuses a finished day without result", () => {
    const entry = kudaLetimLegacy.toEntry(oldBare);
    expect(flightsStateSchema.parse(entry?.state).events).toEqual([]);
    expect(kudaLetimLegacy.toEntry({ finished: true, state: { events: [] } })).toBeNull();
  });

  it("writes back what the original reads", () => {
    const entry = kudaLetimLegacy.toEntry(unfinished);
    const blobs = entry === null ? null : kudaLetimLegacy.toLegacy(entry.state, false, { ignored: 1 });
    expect(blobs?.result).toBeNull();
    expect(oldStateOut.parse(blobs?.state).events).toEqual([{ g: 1 }, { h: 1 }, { g: 2 }]);
    const done = kudaLetimLegacy.toEntry(finishedWon);
    const back = done === null ? null : kudaLetimLegacy.toLegacy(done.state, true, { won: true });
    expect(back?.result).toEqual({ won: true });
  });

  it("builds the original result of a finished state", () => {
    const state: FlightsState = { events: [{ fly: 1 }, { hint: true }, { fly: 0 }], gaveUp: false };
    const day = replay(CITIES, { mystery: 0, start: 3 }, 0, state);
    expect(day).not.toBeNull();
    if (day !== null) {
      const result = oldResultOut.parse(kudaLetimLegacyResult(state, day));
      expect(result).toMatchObject({ flights: 2, gaveUp: false, hints: 1, moves: 2, mystery: "Москва", won: true });
      expect(result.dists).toHaveLength(2);
      expect(result.dists[1]).toBe(0);
      expect(result.dists[0]).toBeGreaterThan(2000);
      const lost = { events: [{ fly: 1 }], gaveUp: true } satisfies FlightsState;
      const gave = replay(CITIES, { mystery: 0, start: 3 }, 0, lost);
      expect(gave === null ? null : oldResultOut.parse(kudaLetimLegacyResult(lost, gave)).gaveUp).toBe(true);
    }
  });
});
