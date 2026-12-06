import { dayIndexSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";

import { readLegacyDays } from "./storage";
import type { LegacyRecord } from "./storage";

/**
 * Streak rule of the original games, ported from their shared `app/src/lib/platform/streak.js`
 * (rule of 2026-12-04): a day counts when it was finished on its own date or the next one, by the
 * player's local midnight; archive catch-up later than that is not a streak day. Today and yesterday,
 * while not counted yet, do not break the current streak. Days with no puzzle are skipped; no game has
 * such gaps today, so callers pass no puzzle list.
 */
export const GRACE_DAYS = 1;

/** Games whose original end screen shows the streak line (`app/src/routes/+page.svelte`). */
export const END_SCREEN_STREAK = new Set(["akrosstih", "krugozor", "kuda-letim"]);

/** A played day: its index and the index of the local date it was finished on, or null. */
export interface StreakDay {
  idx: number;
  doneIdx: number | null;
}

/** Current and best streak, and the days that count. */
export interface Streak {
  current: number;
  max: number;
  counted: ReadonlyArray<number>;
}

/**
 * Tells whether a day counts for the streak.
 *
 * @param day - The played day.
 * @returns Whether it was finished on its date or within the grace days.
 */
export function countsForStreak(day: Readonly<StreakDay>): boolean {
  return day.doneIdx !== null && day.doneIdx >= day.idx && day.doneIdx <= day.idx + GRACE_DAYS;
}

function maxRun(ok: ReadonlySet<number>, low: number, high: number, isGap: (day: number) => boolean): number {
  let max = 0;
  let run = 0;
  for (let day = low; day <= high; day += 1) {
    if (ok.has(day)) {
      run += 1;
      max = Math.max(max, run);
    } else if (!isGap(day)) {
      run = 0;
    }
  }
  return max;
}

function currentRun(ok: ReadonlySet<number>, low: number, today: number, isGap: (day: number) => boolean): number {
  let day = today;
  while (day >= today - GRACE_DAYS && day >= low && !ok.has(day)) {
    day -= 1;
  }
  let current = 0;
  for (; day >= low; day -= 1) {
    if (ok.has(day)) {
      current += 1;
    } else if (!isGap(day)) {
      return current;
    }
  }
  return current;
}

/**
 * Computes the streak the way the original games do.
 *
 * @param days - Played days.
 * @param today - Today's day index.
 * @param puzzleDays - Day indexes that have a puzzle, or null when there are no gaps.
 * @returns Current and best streak and the counted days.
 */
export function computeStreak(
  days: ReadonlyArray<StreakDay>,
  today: number,
  puzzleDays: ReadonlySet<number> | null = null,
): Streak {
  const counted = [...new Set(days.flatMap((day) => (countsForStreak(day) ? [day.idx] : [])))].toSorted(
    (first, second) => first - second,
  );
  const low = counted.at(0);
  const high = counted.at(-1);
  if (low === undefined || high === undefined) {
    return { counted: [], current: 0, max: 0 };
  }
  const ok = new Set(counted);
  const isGap = (day: number): boolean => puzzleDays !== null && !puzzleDays.has(day);
  return {
    counted,
    current: currentRun(ok, low, today, isGap),
    max: maxRun(ok, low, high, isGap),
  };
}

/**
 * The finish day of an original record, as the original `stats.js` `doneDay` reads it: the local date
 * of `finishedAt`, or for old records without it the day itself when it was played on its date.
 *
 * @param record - Original record.
 * @param idx - Its day index.
 * @param anchor - Date of day 0 of the game.
 * @returns Day index of the finish, or null.
 */
export function doneDayOf(record: Readonly<LegacyRecord>, idx: number, anchor: Readonly<Anchor>): number | null {
  if (record.finished !== true) {
    return null;
  }
  const finishedAt = record.finishedAt ?? null;
  if (finishedAt !== null) {
    return dayIndexSince(anchor, finishedAt);
  }
  return record.live === true ? idx : null;
}

/**
 * Reads the streak of a game straight from the original records in this browser.
 *
 * @param legacyId - `GAME.id` of the original app.
 * @param anchor - Date of day 0 of the game.
 * @param today - Today's day index.
 * @returns Current and best streak and the counted days.
 */
export function legacyStreak(legacyId: string, anchor: Readonly<Anchor>, today: number): Streak {
  const records = readLegacyDays([legacyId]).get(legacyId) ?? new Map<number, LegacyRecord>();
  const days = [...records].flatMap(([idx, record]) =>
    record.started === true ? [{ doneIdx: doneDayOf(record, idx, anchor), idx }] : [],
  );
  return computeStreak(days, today);
}
