import { z } from "zod";

import type { DayEntry, Progress } from "@/lib/games/progress";

import { readLegacyDay, readLegacyDays, stampOf, writeLegacyDay } from "./storage";
import type { LegacyJson, LegacyRecord } from "./storage";

/** What a game hands to the original format: the resume blob and, for a finished day, the result blob. */
export interface LegacyBlobs {
  state: LegacyJson;
  /** The original result blob, null while the day is not finished. */
  result: LegacyJson;
}

/**
 * Translates one game's days between the original app and this one. Each game has its own file in
 * `src/lib/legacy/`, listed in `src/lib/legacy/index.ts`; the shapes come from the game repo's `GameComponent.svelte` and `index.js`.
 */
export interface LegacyAdapter {
  /** Game id in this app (`src/lib/hub/games.ts`). */
  game: string;
  /** `GAME.id` of the original app: the localStorage namespace. */
  legacyId: string;
  /**
   * Turns an original record into this app's entry.
   *
   * @returns The entry, or null when the record cannot be read (it is then left alone).
   */
  toEntry: (record: Readonly<LegacyRecord>) => DayEntry | null;
  /**
   * Turns this app's state into the original blobs.
   *
   * @param state - This app's saved state.
   * @param finished - Whether the day is finished.
   * @param result - The original result blob the game built when the day finished (each adapter file
   *   exports the typed builder the game component calls), or null.
   * @returns Blobs, or null when the state cannot be expressed in the original format.
   */
  toLegacy: (state: LegacyJson, finished: boolean, result: LegacyJson) => LegacyBlobs | null;
}

/**
 * Key under which progress remembers the stamp of a legacy day it has already taken in.
 *
 * @param game - Game id in this app.
 * @param day - Day index.
 * @returns Key such as `krugozor:3`.
 */
export function seenKey(game: string, day: number): string {
  return `${game}:${String(day)}`;
}

/**
 * Takes in the days the original apps saved in this browser. A legacy day is read when it changed after
 * the last time it was taken in (so a day replayed here is not brought back, while a day played in the
 * old design later is). A finished day here is never replaced by an unfinished one from there.
 *
 * @param progress - Progress of this app.
 * @param legacy - Legacy records by game id in this app and day index.
 * @param list - Adapters to use.
 * @returns Progress with the legacy days merged in.
 */
export function mergeLegacy(
  progress: Readonly<Progress>,
  legacy: ReadonlyMap<string, ReadonlyMap<number, LegacyRecord>>,
  list: ReadonlyArray<LegacyAdapter>,
): Progress {
  const days: Progress["days"] = { ...progress.days };
  const seen: Progress["legacySeen"] = { ...progress.legacySeen };
  for (const adapter of list) {
    const records = legacy.get(adapter.game);
    if (records !== undefined) {
      const gameDays = { ...days[adapter.game] };
      for (const [day, record] of records) {
        takeIn(adapter, day, record, gameDays, seen);
      }
      days[adapter.game] = gameDays;
    }
  }
  return { ...progress, days, legacySeen: seen };
}

function takeIn(
  adapter: Readonly<LegacyAdapter>,
  day: number,
  record: Readonly<LegacyRecord>,
  gameDays: Record<string, DayEntry>,
  seen: Progress["legacySeen"],
): void {
  const key = seenKey(adapter.game, day);
  const stamp = stampOf(record);
  const previous = seen[key];
  if (previous !== undefined && stamp <= previous) {
    return;
  }
  const read = adapter.toEntry(record);
  const entry =
    read === null || record.elapsedMs === undefined
      ? read
      : { ...read, elapsedMs: record.elapsedMs };
  const current = gameDays[String(day)];
  if (entry !== null && !(current?.finished === true && !entry.finished)) {
    gameDays[String(day)] = entry;
  }
  seen[key] = stamp;
}

/**
 * Reads the legacy days of the given games from this browser.
 *
 * @param list - Adapters to read for.
 * @returns Records by game id in this app and day index.
 */
export function readAllLegacy(
  list: ReadonlyArray<LegacyAdapter>,
): Map<string, Map<number, LegacyRecord>> {
  const byLegacyId = readLegacyDays(list.map((each) => each.legacyId));
  const out = new Map<string, Map<number, LegacyRecord>>();
  for (const adapter of list) {
    const days = byLegacyId.get(adapter.legacyId);
    if (days !== undefined) {
      out.set(adapter.game, days);
    }
  }
  return out;
}

const resultObject = z.record(z.string(), z.json());

/**
 * Adds the play time to a result the way the original `handleFinish` does (`{ ...result, ms }`); several
 * games score by it.
 *
 * @param result - Result blob from the game.
 * @param elapsedMs - Active play time of the day.
 * @returns The result with `ms`, or unchanged when there is no time or it already has one.
 */
function withTime(result: LegacyJson, elapsedMs: number): LegacyJson {
  const parsed = resultObject.safeParse(result);
  if (!parsed.success || elapsedMs <= 0 || parsed.data["ms"] !== undefined) {
    return result;
  }
  return { ...parsed.data, ms: elapsedMs };
}

/**
 * Builds the original record of a day from this app's entry, keeping what the original stored before.
 *
 * @param blobs - The game's blobs.
 * @param finished - Whether the day is finished.
 * @param elapsedMs - Active play time timed here, or undefined to keep the time stored before.
 * @param previous - The record stored before, if any.
 * @param live - Whether the day is played on its own date (used when there was no record).
 * @param now - Current time in ms since epoch.
 * @returns The record to store.
 */
export function legacyRecordOf(
  blobs: Readonly<LegacyBlobs>,
  finished: boolean,
  elapsedMs: number | undefined,
  previous: Readonly<LegacyRecord> | null,
  live: boolean,
  now: number,
): LegacyRecord {
  const finishedAt = previous?.finishedAt ?? null;
  const time = elapsedMs ?? previous?.elapsedMs ?? 0;
  return {
    ...previous,
    elapsedMs: time,
    finished,
    finishedAt: finished ? (finishedAt ?? now) : finishedAt,
    live: previous?.live ?? live,
    result: finished ? withTime(blobs.result, time) : (previous?.result ?? null),
    started: true,
    startedAt: previous?.startedAt ?? now,
    state: blobs.state,
  };
}

/**
 * Writes a day back in the original format, so the old design and the account sync see it.
 *
 * @param adapter - The game's adapter.
 * @param day - Day index.
 * @param entry - The entry just saved.
 * @param live - Whether the day is played on its own date.
 * @param result - The original result blob from the game, or null.
 * @returns The stamp written, or null when nothing was written.
 */
export function writeBack(
  adapter: Readonly<LegacyAdapter>,
  day: number,
  entry: Readonly<DayEntry>,
  live: boolean,
  result: LegacyJson,
): number | null {
  const blobs = adapter.toLegacy(entry.state, entry.finished, result);
  if (blobs === null) {
    return null;
  }
  const previous = readLegacyDay(adapter.legacyId, day);
  const record = legacyRecordOf(blobs, entry.finished, entry.elapsedMs, previous, live, Date.now());
  return writeLegacyDay(adapter.legacyId, day, record);
}
