import { z } from "zod";

import { storageGet, storageSet } from "@/lib/account/client";
import { analyticsOff } from "@/lib/analytics";

/**
 * Client of the daily results table (`POST` and `GET /api/results` on the games-accounts Worker, spec in its
 * `README.md` § Daily results table). Port of the originals' `platform/results.js` (daily_github_game) and
 * ru-catfishing `app/src/lib/results.js`, with the same localStorage keys, so a day already sent by the old
 * design is never sent again: `<game>_cid` (anonymous id, shared with the stats client), `<game>_sent_result_day<N>`
 * (set only once the server answered) and `<game>_place_day<N>` (last known place, for the end screen).
 * Ranking happens on the server (`RANK` in games-accounts `src/results.js`).
 */

const API = "/api/results";
const OK = 200;
const BAD_REQUEST = 400;

/** Who the table shows. */
export type ResultsFilter = "all" | "friends" | "users" | "anon";

/** A finished day as the table takes it. */
export interface DayResult {
  /** Score by the game's own rule, or null for games ranked by time only. */
  score: number | null;
  /** Play time in ms; 0 in untimed games. */
  ms: number;
  /** Whether the player solved the day or gave up. */
  outcome: "solved" | "gave_up";
  /** Extra columns of the table, by caption. */
  cols: Readonly<Record<string, string>> | null;
  /** Whether the day was played from the archive. */
  archive: boolean;
}

/** The player's place among everyone who played a day. */
export interface Place {
  /** Place, or null for a day given up. */
  place: number | null;
  /** Players of the day. */
  players: number;
}

const placeSchema = z.object({ place: z.number().nullable(), players: z.number() });
const postReplySchema = z.object({
  place: z.number().nullable().optional(),
  players: z.number().optional(),
});
const rowSchema = z.object({
  anon: z.boolean(),
  avatar: z.number().nullable().optional(),
  archive: z.boolean(),
  cols: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]).transform(String))
    .nullable(),
  me: z.boolean(),
  ms: z.number(),
  name: z.string().nullable(),
  outcome: z.enum(["solved", "gave_up"]),
  pid: z.string().nullable().optional(),
  place: z.number().nullable(),
  score: z.number().nullable(),
  signedIn: z.boolean(),
  tag: z.string(),
});
const pageSchema = z.object({
  me: rowSchema.nullable(),
  next: z.number().nullable(),
  players: z.number(),
  rows: z.array(rowSchema),
  total: z.number(),
});

/** One line of the table as the server sends it. */
export type ResultRow = z.infer<typeof rowSchema>;
/** One page of the table. */
export type ResultsPage = z.infer<typeof pageSchema>;

const sentKey = (game: string, day: number): string => `${game}_sent_result_day${String(day)}`;
const placeKey = (game: string, day: number): string => `${game}_place_day${String(day)}`;

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `c${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/**
 * The anonymous id of this browser for a game, made on first use (`<game>_cid`, as the originals' `clientId()`).
 *
 * @param game - Original `GAME.id`.
 * @returns The id, or null without storage.
 */
export function anonId(game: string): string | null {
  const key = `${game}_cid`;
  const known = storageGet(key);
  if (known !== null && known !== "") {
    return known;
  }
  if (typeof localStorage === "undefined") {
    return null;
  }
  const made = randomId();
  storageSet(key, made);
  return storageGet(key) === made ? made : null;
}

/** localStorage key of the one anonymous id shared by every game of this browser. */
export const BROWSER_ID_KEY = "ig_cid";

/**
 * The anonymous id of this browser shared by all games (`ig_cid`), made on first use. Sent next to the per-game
 * `anonId` only to count people across games; the per-game id keeps places, history and sign-in merges as they were.
 * Not sent when the visitor switched statistics off («Не собирать статистику»).
 *
 * @returns The id, or null when statistics are off or there is no storage.
 */
export function browserId(): string | null {
  if (analyticsOff()) {
    return null;
  }
  return anonId("ig");
}

function savePlace(game: string, day: number, place: Readonly<Place>): void {
  storageSet(placeKey(game, day), JSON.stringify(place));
}

/**
 * The last known place of a day on this device.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @returns The place, or null.
 */
export function cachedPlace(game: string, day: number): Place | null {
  try {
    const parsed = placeSchema.safeParse(JSON.parse(storageGet(placeKey(game, day)) ?? "null"));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function readJson(response: Response): Promise<z.core.util.JSONType | null> {
  if (!(response.headers.get("content-type") ?? "").includes("json")) {
    return null;
  }
  try {
    const parsed = z.json().safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Sends the first finish of a day, once per browser. A network failure or a host without the API leaves the
 * day unsent, so it goes on a later visit; a 400 means the server will never take it and stops the retries.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param result - The finished day.
 * @returns The place, or null when unknown.
 */
export async function submitResult(
  game: string,
  day: number,
  result: Readonly<DayResult>,
): Promise<Place | null> {
  if (typeof fetch === "undefined") {
    return null;
  }
  if (storageGet(sentKey(game, day)) !== null) {
    return cachedPlace(game, day);
  }
  const anon = anonId(game);
  try {
    const response = await fetch(API, {
      body: JSON.stringify({ anonId: anon, browserId: browserId(), day, game, ...result }),
      cache: "no-store",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Acct": "1" },
      keepalive: true,
      method: "POST",
    });
    const data = postReplySchema.safeParse(await readJson(response));
    if (response.status === OK && data.success) {
      storageSet(sentKey(game, day), "1");
      const place = { place: data.data.place ?? null, players: data.data.players ?? 0 };
      savePlace(game, day, place);
      return place;
    }
    if (response.status === BAD_REQUEST && data.success) {
      storageSet(sentKey(game, day), "rejected");
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Reads one page of the table of a day (50 lines, best first).
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param offset - Lines to skip.
 * @param filter - Who to show.
 * @returns The page, or null when the table cannot be read.
 */
export async function fetchResults(
  game: string,
  day: number,
  offset = 0,
  filter: ResultsFilter = "all",
): Promise<ResultsPage | null> {
  if (typeof fetch === "undefined") {
    return null;
  }
  const query = new URLSearchParams({ day: String(day), filter, game, offset: String(offset) });
  const anon = anonId(game);
  if (anon !== null) {
    query.set("anonId", anon);
  }
  try {
    const response = await fetch(`${API}?${query.toString()}`, {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) {
      return null;
    }
    const parsed = pageSchema.safeParse(await readJson(response));
    if (!parsed.success) {
      return null;
    }
    const { me, players } = parsed.data;
    if (me !== null && offset === 0 && filter === "all") {
      savePlace(game, day, { place: me.place, players });
    }
    return parsed.data;
  } catch {
    return null;
  }
}

/**
 * Sends a finished day if it was not sent yet, then reads the player's place from the table.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param result - The finished day.
 * @returns The place, or null when unknown.
 */
export async function placeOf(
  game: string,
  day: number,
  result: Readonly<DayResult>,
): Promise<Place | null> {
  const sent = await submitResult(game, day, result);
  const page = await fetchResults(game, day);
  if (page?.me) {
    return { place: page.me.place, players: page.players };
  }
  return sent ?? cachedPlace(game, day);
}

/**
 * Shown name of a line: the account name, or «Аноним ··54ab».
 *
 * @param row - The line.
 * @returns Name.
 */
export function rowName(row: Readonly<ResultRow>): string {
  return row.name ?? `Аноним ··${row.tag}`;
}
