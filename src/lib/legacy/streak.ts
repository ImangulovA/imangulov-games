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
 * @param taken - Unfinished days taken by score (`useTakenDays`), counted by their start date.
 * @returns Current and best streak and the counted days.
 */
export function legacyStreak(
  legacyId: string,
  anchor: Readonly<Anchor>,
  today: number,
  taken: ReadonlySet<number> = new Set(),
): Streak {
  const records = readLegacyDays([legacyId]).get(legacyId) ?? new Map<number, LegacyRecord>();
  return computeStreak(streakDaysOf(records, anchor, taken), today);
}

/**
 * The streak day of an unfinished day taken by score (Кругозор with six orbs): the moment the score was reached is
 * not stored, so the day counts by the date it was started, or by its own date when it was played live.
 *
 * @param record - Original record.
 * @param idx - Its day index.
 * @param anchor - Date of day 0 of the game.
 * @returns Day index taken as the finish, or null.
 */
function takenDayOf(record: Readonly<LegacyRecord>, idx: number, anchor: Readonly<Anchor>): number | null {
  const startedAt = record.startedAt ?? null;
  if (startedAt !== null) {
    return dayIndexSince(anchor, startedAt);
  }
  return record.live === true ? idx : null;
}

/**
 * The played days of a game as the streak reads them: finished days by their finish date, and days taken by score
 * while a part is still open (see {@link takenDayOf}).
 *
 * @param records - The game's original records by day.
 * @param anchor - Date of day 0 of the game.
 * @param taken - Unfinished days taken by score (`useTakenDays`).
 * @returns The started days with the day each counts on.
 */
export function streakDaysOf(
  records: ReadonlyMap<number, LegacyRecord>,
  anchor: Readonly<Anchor>,
  taken: ReadonlySet<number>,
): Array<StreakDay> {
  return [...records].flatMap(([idx, record]) => {
    if (record.started !== true) {
      return [];
    }
    const doneIdx =
      record.finished !== true && taken.has(idx) ? takenDayOf(record, idx, anchor) : doneDayOf(record, idx, anchor);
    return [{ doneIdx, idx }];
  });
}
