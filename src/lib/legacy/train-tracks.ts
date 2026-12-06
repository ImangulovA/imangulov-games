import { z } from "zod";

import { trackStateSchema } from "@/lib/games/train-tracks";
import type { TrackDay, TrackState } from "@/lib/games/train-tracks";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

/**
 * The original resume blob (`onprogress` in `GameComponent.svelte` `commit()`): `{ edges, blocked, done }`.
 * The component reads each with a default (`saved?.edges ?? []`, `saved?.blocked ?? []`, `saved?.done ?? false`).
 */
const oldStateSchema = z.looseObject({
  blocked: z.array(z.string()).optional(),
  done: z.boolean().optional(),
  edges: z.array(z.string()).optional(),
});

/** The original result blob (`onfinish`): `{ won, tier, size, track }`, `ms` added by the shell. */
const oldResultSchema = z.looseObject({
  size: z.string().optional(),
  tier: z.string().optional(),
  track: z.number().optional(),
  won: z.boolean().optional(),
});

/**
 * Builds what the original's `onfinish` produces for a solved day (without `ms`).
 *
 * @param state - Finished state of this app.
 * @param day - The day played.
 * @returns The result blob `{ won, tier, size, track }`.
 */
export function trainTracksLegacyResult(
  state: Readonly<TrackState>,
  day: Readonly<TrackDay>,
): LegacyJson {
  return {
    size: `${String(day.rows)}×${String(day.cols)}`,
    tier: day.tier,
    track: day.solution.length,
    won: state.done,
  };
}

/**
 * train-tracks: days of the original app (`GAME.id` `train-tracks`). The state shapes are the same
 * (`edges`, `blocked`, `done`), so the translation only fills in what old saves lack.
 */
export const trainTracksLegacy: LegacyAdapter = {
  game: "train-tracks",
  legacyId: "train-tracks",
  toEntry: (record) => {
    const parsed = oldStateSchema.safeParse(record.state ?? {});
    const result = oldResultSchema.safeParse(record.result ?? {});
    if (!parsed.success) {
      return null;
    }
    const finished =
      record.finished === true || (result.success && result.data.won === true);
    if (!finished && record.state === undefined) {
      return null;
    }
    const { blocked = [], edges = [] } = parsed.data;
    return {
      finished,
      state: { blocked, done: finished || parsed.data.done === true, edges },
      summary: finished ? "✓" : "",
    };
  },
  toLegacy: (state, finished, result) => {
    const parsed = trackStateSchema.safeParse(state);
    if (!parsed.success) {
      return null;
    }
    return {
      result: finished ? result : null,
      state: { blocked: parsed.data.blocked, done: parsed.data.done, edges: parsed.data.edges },
    };
  },
};
