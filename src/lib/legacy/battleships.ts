import { z } from "zod";

import { fleetStateSchema } from "@/lib/games/battleships";
import type { FleetDay, FleetState } from "@/lib/games/battleships";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

/**
 * The original resume blob (battleships `GameComponent.svelte` `commit()` -> `onprogress`): cell keys
 * `"r,c"` the player marked, cells revealed by hints, sizes of the hints used. Old saves may lack the
 * newer fields (the original reads them with `?? []` / `?? false`).
 */
const oldStateSchema = z.looseObject({
  done: z.boolean().optional(),
  hintShip: z.array(z.string()).optional(),
  hintWater: z.array(z.string()).optional(),
  hintsUsed: z.array(z.number()).optional(),
  ship: z.array(z.string()).optional(),
  water: z.array(z.string()).optional(),
});

/** Base score of the original (`scoreFor`): 50 minus size squared for every hint used. */
const BASE_SCORE = 50;

function unique(...lists: ReadonlyArray<ReadonlyArray<string>>): Array<string> {
  return [...new Set(lists.flat())];
}

/**
 * Builds what the original `onfinish` returns for a solved day, without `ms`. This app has no hints,
 * so `hintsUsed` is empty and the score is the full 50.
 *
 * @param state - The finished state.
 * @param day - The day.
 * @returns The original result blob.
 */
export function battleshipsLegacyResult(
  state: Readonly<FleetState>,
  day: Readonly<FleetDay>,
): LegacyJson {
  return {
    fleet: [...day.fleet],
    hintsUsed: [],
    score: BASE_SCORE,
    size: `${String(day.rows)}×${String(day.cols)}`,
    tier: day.tier,
    won: state.done,
  };
}

/** Days of the original app (`GAME.id` `battleships`). */
export const battleshipsLegacy: LegacyAdapter = {
  game: "battleships",
  legacyId: "battleships",
  toEntry: (record) => {
    const parsed = oldStateSchema.safeParse(record.state);
    if (!parsed.success) {
      return null;
    }
    const old = parsed.data;
    const finished = record.finished === true || old.done === true;
    const state: FleetState = {
      done: finished,
      ship: unique(old.ship ?? [], old.hintShip ?? []),
      water: unique(old.water ?? [], old.hintWater ?? []),
    };
    return { finished, state, summary: finished ? "✓" : "" };
  },
  toLegacy: (state, finished, result) => {
    const parsed = fleetStateSchema.safeParse(state);
    if (!parsed.success) {
      return null;
    }
    return {
      result: finished ? result : null,
      state: {
        done: parsed.data.done,
        hintShip: [],
        hintWater: [],
        hintsUsed: [],
        ship: parsed.data.ship,
        water: parsed.data.water,
      },
    };
  },
};
