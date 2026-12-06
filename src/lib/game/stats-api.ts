import { z } from "zod";

import { storageGet, storageSet } from "@/lib/account/client";
import { KOTORYB_LEGACY_ID } from "@/lib/legacy/kotoryb";
import { anonId, reportingAllowed } from "@/lib/results/client";

import { pointsOf } from "./player";
import type { Result } from "./player";

/**
 * Client of Которыб's stats Worker (ru-catfishing `backend/src/index.js`): `POST /result` once per finished day,
 * `POST /open` when an answer's article is opened, `GET /agg` for the other players' numbers. Port of ru-catfishing
 * `app/src/lib/api.js` with the same Worker, the same `rucatfish_cid` and the same `rucatfish_sent_day<N>` flag,
 * so the old and the new design count each day once. Bodies go as text/plain: a CORS simple request, no preflight.
 * The Worker answers only the origins in its `ALLOWED_ORIGINS` (imangulov.uk), so elsewhere every call is a no-op.
 */

const PRODUCTION_HOST = "imangulov.uk";
const WORKER = "https://ru-catfishing-stats.ru-catfishing.workers.dev";
const MAX_DAYS = 80;
const HALVES = 2;

const localApiSchema = z.string().min(1);

function statsApi(): string | null {
  const local = localApiSchema.safeParse(import.meta.env["VITE_KOTORYB_STATS_API"]);
  if (local.success) {
    return local.data;
  }
  if (typeof location === "undefined" || typeof fetch === "undefined") {
    return null;
  }
  return location.hostname === PRODUCTION_HOST ? WORKER : null;
}

const countsSchema = z.object({ half: z.number(), miss: z.number(), win: z.number() });
const aggSchema = z.object({
  allTimeAvg: z.number().nullable(),
  avgByDay: z.record(z.string(), z.object({ avg: z.number(), n: z.number() })),
  dist: z.record(z.string(), z.record(z.string(), z.number())),
  ok: z.literal(true),
  puzzle: z.record(z.string(), z.record(z.string(), countsSchema)),
});

/** Other players' numbers, as `GET /agg` sends them. */
export type Aggregates = z.infer<typeof aggSchema>;

/** Body of a POST to the Worker. */
type Payload = Readonly<Record<string, number | string | null | ReadonlyArray<string>>>;

async function post(path: string, payload: Payload): Promise<boolean> {
  const api = statsApi();
  if (api === null || !reportingAllowed()) {
    return false;
  }
  try {
    const response = await fetch(api + path, {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "text/plain" },
      keepalive: true,
      method: "POST",
    });
    return response.ok;
  } catch {
    return false;
  }
}

function cellOf(result: Result | null): "win" | "half" | "miss" {
  if (result === "win" || result === "half") {
    return result;
  }
  return "miss";
}

/**
 * Sends a finished day once per browser; the flag is set only after the Worker confirmed it.
 *
 * @param day - Day index.
 * @param results - Outcome of each article.
 */
export async function submitDayStats(
  day: number,
  results: ReadonlyArray<Result | null>,
): Promise<void> {
  const flag = `${KOTORYB_LEGACY_ID}_sent_day${String(day)}`;
  if (statsApi() === null || storageGet(flag) !== null) {
    return;
  }
  const sent = await post("/result", {
    cells: results.map((result) => cellOf(result)),
    clientId: anonId(KOTORYB_LEGACY_ID),
    day,
    score2: Math.round(pointsOf(results) * HALVES),
  });
  if (sent) {
    storageSet(flag, "1");
  }
}

/**
 * Counts an opening of an answer's article.
 *
 * @param day - Day index.
 * @param index - Article index in the day.
 */
export function submitOpen(day: number, index: number): void {
  void post("/open", { day, idx: index });
}

/**
 * Reads the other players' numbers for some days (the Worker takes up to 80).
 *
 * @param days - Day indexes.
 * @returns The numbers, or null when unavailable.
 */
export async function fetchAggregates(days: ReadonlyArray<number>): Promise<Aggregates | null> {
  const api = statsApi();
  if (api === null) {
    return null;
  }
  const query = encodeURIComponent(days.slice(-MAX_DAYS).join(","));
  try {
    const response = await fetch(`${api}/agg?days=${query}`);
    if (!response.ok) {
      return null;
    }
    const parsed = aggSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
