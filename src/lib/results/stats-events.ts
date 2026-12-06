import { z } from "zod";

import { storageGet, storageSet } from "@/lib/account/client";

import { anonId, reportingAllowed } from "./client";

/**
 * Start and finish events for the games with their own stats Worker (anagram, battleships, train-tracks), ported
 * from the originals' `platform/api.js`: `POST /start` and `POST /finish` once per day, marked sent in
 * `<GAME.id>_sent_<kind>_day<N>` only after the Worker confirmed, with the same `<GAME.id>_cid`, so a day the old
 * design already reported is not sent again. The Workers answer only imangulov.uk (`ALLOWED_ORIGINS`), so elsewhere
 * nothing is sent; `VITE_GAME_STATS_API` points every game at a local Worker for testing.
 */

const PRODUCTION_HOST = "imangulov.uk";
const localApiSchema = z.string().min(1);

/** A game's stats Worker. */
export interface StatsTarget {
  /** The Worker's address. */
  api: string;
  /** The game key the Worker counts under (`GAME.statsId || GAME.id`). */
  game: string;
  /** `GAME.id` of the original: the localStorage namespace. */
  legacyId: string;
}

/**
 * The Worker address to talk to on this host.
 *
 * @param target - The game's Worker.
 * @returns The address, or null where the Worker would refuse the origin.
 */
export function workerOf(target: Readonly<Pick<StatsTarget, "api">>): string | null {
  const local = localApiSchema.safeParse(import.meta.env["VITE_GAME_STATS_API"]);
  if (local.success) {
    return local.data;
  }
  if (typeof location === "undefined" || typeof fetch === "undefined") {
    return null;
  }
  return location.hostname === PRODUCTION_HOST ? target.api : null;
}

const sentKey = (legacyId: string, kind: string, day: number): string =>
  `${legacyId}_sent_${kind}_day${String(day)}`;

async function once(
  target: Readonly<StatsTarget>,
  kind: "start" | "finish",
  day: number,
  extra: Readonly<Record<string, number | null>>,
): Promise<void> {
  const api = workerOf(target);
  if (
    api === null ||
    !reportingAllowed() ||
    storageGet(sentKey(target.legacyId, kind, day)) !== null
  ) {
    return;
  }
  try {
    const response = await fetch(`${api}/${kind}`, {
      body: JSON.stringify({ clientId: anonId(target.legacyId), day, game: target.game, ...extra }),
      headers: { "Content-Type": "text/plain" },
      keepalive: true,
      method: "POST",
    });
    if (response.ok) {
      storageSet(sentKey(target.legacyId, kind, day), "1");
    }
  } catch {
    /* Best effort: an unsent event goes on a later visit. */
  }
}

/**
 * Reports that the player began a day.
 *
 * @param target - The game's Worker.
 * @param day - Day index.
 * @returns When the request is done.
 */
export function submitStart(target: Readonly<StatsTarget>, day: number): Promise<void> {
  return once(target, "start", day, {});
}

/**
 * Reports a finished day with its active time and score.
 *
 * @param target - The game's Worker.
 * @param day - Day index.
 * @param ms - Active play time.
 * @param score - Score by the game's rule, or null.
 * @returns When the request is done.
 */
export function submitFinish(
  target: Readonly<StatsTarget>,
  day: number,
  ms: number,
  score: number | null,
): Promise<void> {
  return once(target, "finish", day, { ms: Math.round(ms), score });
}

const countsSchema = z.object({
  agg: z.record(z.string(), z.object({ finished: z.number(), started: z.number() })),
});

/** How many players started and finished a day, by the game's stats Worker. */
export interface DayCounts {
  /** Players who opened the day. */
  started: number;
  /** Players who finished it. */
  finished: number;
}

/**
 * Reads the Worker's counts for days, as the originals' stats page (`platform/api.js` `fetchAgg`). The query uses the
 * key the events are counted under (`statsId`): the original anagram pages asked with `GAME.id` and got nothing back.
 *
 * @param target - The game's Worker and key.
 * @param days - Day indexes.
 * @returns Counts by day; empty when the Worker is off here or did not answer.
 */
export async function fetchDayCounts(
  target: Readonly<Pick<StatsTarget, "api" | "game">>,
  days: ReadonlyArray<number>,
): Promise<ReadonlyMap<number, DayCounts>> {
  const api = workerOf(target);
  if (api === null || days.length === 0) {
    return new Map();
  }
  try {
    const query = encodeURIComponent(days.join(","));
    const response = await fetch(`${api}/agg?game=${encodeURIComponent(target.game)}&days=${query}`);
    const parsed = countsSchema.safeParse(response.ok ? await response.json() : null);
    return parsed.success
      ? new Map(Object.entries(parsed.data.agg).map(([day, counts]) => [Number(day), counts]))
      : new Map();
  } catch {
    return new Map();
  }
}
