import { z } from "zod";

import {
  callApi,
  dropUser,
  getAccountState,
  refreshAccount,
  storageGet,
  storageKeys,
  storageRemove,
  storageSet,
} from "./client";
import { pick } from "./merge";
import type { SyncMeta } from "./merge";

/**
 * Sync of the per-day records `<game>_day<N>` with the account (accounts spec 6.3). Port of the original
 * games' `platform/account.js`, with the same localStorage keys, so the old and the new design on one
 * origin share cursors and never push the same day twice for nothing:
 * `acct_since_<game>` (the server cursor, opaque), `acct_mark_<game>` (newest `updatedAt` pushed, this
 * device's clock), `acct_dirty_<game>` (days queued by a save). This app keeps its days in the original
 * format (`src/lib/legacy/`), so syncing those records is all it takes; after a sync that changed days it
 * fires `acct:synced` and the pages read their progress again.
 */

/** Event fired on `window` after a sync wrote server days into this browser. */
export const SYNCED_EVENT = "acct:synced";

const DEBOUNCE_MS = 10_000;
const KEEPALIVE_LIMIT = 60_000;
const UNAUTHORIZED = 401;

const metaSchema = z.looseObject({
  finished: z.boolean().optional(),
  finishedAt: z.number().nullable().optional(),
  startedAt: z.number().nullable().optional(),
  updatedAt: z.number().optional(),
});
const serverRecordSchema = z.object({
  blob: z.string(),
  day: z.number().int(),
  finished: z.boolean(),
  finishedAt: z.number().nullable(),
  updatedAt: z.number(),
});
const syncReplySchema = z.object({
  records: z.array(z.json()).default([]),
  since: z.union([z.number(), z.string()]).nullable().optional(),
});
const dirtySchema = z.array(z.number());

interface DayRecord extends SyncMeta {
  day: number;
  blob: string;
}

const sinceKey = (game: string): string => `acct_since_${game}`;
const dirtyKey = (game: string): string => `acct_dirty_${game}`;
const markKey = (game: string): string => `acct_mark_${game}`;

function toRecord(day: number, raw: string): DayRecord | null {
  try {
    const parsed = metaSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return null;
    }
    const finishedAt = parsed.data.finishedAt ?? null;
    return {
      blob: raw,
      day,
      finished: parsed.data.finished === true,
      finishedAt,
      updatedAt: parsed.data.updatedAt ?? finishedAt ?? parsed.data.startedAt ?? 0,
    };
  } catch {
    return null;
  }
}

function localRecords(game: string): Array<DayRecord> {
  const prefix = `${game}_day`;
  const out: Array<DayRecord> = [];
  for (const key of storageKeys()) {
    const day = key.startsWith(prefix) ? key.slice(prefix.length) : "";
    const raw = /^-?\d+$/u.test(day) ? storageGet(key) : null;
    const record = raw === null ? null : toRecord(Number(day), raw);
    if (record !== null) {
      out.push(record);
    }
  }
  return out.toSorted((a, b) => a.day - b.day);
}

/**
 * Merges one server record into this browser with the 6.1 rule.
 *
 * @param game - Account game id (the localStorage prefix owner, such as `krugozor-ru`).
 * @param value - Record from the server.
 * @returns The day when this browser changed, else null.
 */
export function applyServerRecord(game: string, value: z.infer<ReturnType<typeof z.json>>): number | null {
  const parsed = serverRecordSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  const server = parsed.data;
  const key = `${game}_day${String(server.day)}`;
  const raw = storageGet(key);
  const local = raw === null ? null : toRecord(server.day, raw);
  const win = local === null ? server : pick(local, server);
  if (win.blob === raw) {
    return null;
  }
  storageSet(key, win.blob);
  return server.day;
}

function readDirty(game: string): Set<number> {
  try {
    const parsed = dirtySchema.safeParse(JSON.parse(storageGet(dirtyKey(game)) ?? "[]"));
    return new Set(parsed.success ? parsed.data : []);
  } catch {
    return new Set();
  }
}

function writeDirty(game: string, days: ReadonlySet<number>): void {
  if (days.size > 0) {
    storageSet(dirtyKey(game), JSON.stringify([...days]));
  } else {
    storageRemove(dirtyKey(game));
  }
}

function readSince(game: string): number | string | null {
  const cursor = storageGet(sinceKey(game));
  if (cursor === null) {
    return null;
  }
  return /^-?\d+$/u.test(cursor) ? Number(cursor) : cursor;
}

function announce(game: string, changed: ReadonlyArray<number>): void {
  if (changed.length > 0) {
    window.dispatchEvent(new CustomEvent(SYNCED_EVENT, { detail: { changed, game } }));
  }
}

async function doSync(game: string, keepalive: boolean): Promise<Array<number> | null> {
  if (getAccountState().user === null) {
    return null;
  }
  const since = readSince(game);
  const mark = Number(storageGet(markKey(game))) || 0;
  const dirty = readDirty(game);
  const records = localRecords(game).filter(
    (each) => since === null || dirty.has(each.day) || each.updatedAt > mark,
  );
  const body = { game, records: records.map((each) => ({ ...each })), since: since ?? 0 };
  const small = JSON.stringify(body).length < KEEPALIVE_LIMIT;
  const reply = await callApi("/sync", body, keepalive && small).catch(() => null);
  if (reply?.status === UNAUTHORIZED) {
    dropUser();
    return null;
  }
  const parsed = syncReplySchema.safeParse(reply?.data);
  if (reply === null || !reply.ok || !parsed.success) {
    return null;
  }
  const changed = parsed.data.records.flatMap((each) => {
    const day = applyServerRecord(game, each);
    return day === null ? [] : [day];
  });
  if (parsed.data.since !== undefined && parsed.data.since !== null) {
    storageSet(sinceKey(game), String(parsed.data.since));
  }
  storageSet(markKey(game), String(Math.max(mark, ...records.map((each) => each.updatedAt))));
  const left = readDirty(game);
  for (const each of records) {
    left.delete(each.day);
  }
  writeDirty(game, left);
  announce(game, changed);
  return changed;
}

const inflight = new Map<string, Promise<Array<number> | null>>();

/**
 * Pushes this browser's changed days of one game and takes in the server's (`POST /api/sync`). One sync
 * per game at a time; a second call waits for the first.
 *
 * @param game - Account game id.
 * @param keepalive - Whether the request may outlive the page (tab closing).
 * @returns Days this browser took from the server, or null (signed out, offline, error).
 */
export function syncGame(game: string, keepalive = false): Promise<Array<number> | null> {
  const previous = inflight.get(game) ?? Promise.resolve(null);
  const next = previous.then(() => doSync(game, keepalive));
  inflight.set(
    game,
    next.catch(() => null),
  );
  return next;
}

const timers = new Map<string, number>();
let hiddenHooked = false;

/** Sends every queued game now (tab hidden). */
export function flushAll(): void {
  for (const [game, timer] of timers) {
    window.clearTimeout(timer);
    timers.delete(game);
    void syncGame(game, true);
  }
}

function hookHidden(): void {
  if (!hiddenHooked) {
    hiddenHooked = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushAll();
      }
    });
  }
}

/**
 * Queues a saved day for upload: right away when it was just finished, otherwise after 10 s of quiet or
 * when the tab is hidden. Does nothing while signed out.
 *
 * @param game - Account game id.
 * @param day - Day index.
 * @param immediate - Whether to send now.
 */
export function queuePush(game: string, day: number, immediate: boolean): void {
  if (getAccountState().user === null) {
    return;
  }
  const dirty = readDirty(game);
  dirty.add(day);
  writeDirty(game, dirty);
  hookHidden();
  window.clearTimeout(timers.get(game));
  timers.delete(game);
  if (immediate) {
    void syncGame(game, true);
    return;
  }
  timers.set(
    game,
    window.setTimeout(() => {
      timers.delete(game);
      void syncGame(game);
    }, DEBOUNCE_MS),
  );
}

let started: Promise<void> | null = null;

/**
 * Learns the sign-in state and, when signed in, syncs every game once. Runs once per page load.
 *
 * @param games - Account game ids.
 * @returns Promise settled when done.
 */
export function startAccount(games: ReadonlyArray<string>): Promise<void> {
  started ??= (async (): Promise<void> => {
    const user = await refreshAccount();
    if (user !== null) {
      await Promise.all(games.map((game) => syncGame(game)));
    }
  })().catch(() => {
    /* Offline or API error: the page works from this browser's days. */
  });
  return started;
}
