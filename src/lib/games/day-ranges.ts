import { z } from "zod";

import ranges from "./day-ranges.json";

/**
 * Which days each game has, as written by `bun run sync:days` from the original repos, and which of them a player
 * may open. Ported from the originals' `platform/days.js` (`availableDays`, `resolveDay`) and `platform/unlock.js`:
 * days after today are open only to the site owner (`user.admin`); the original's `?unlock=<password>` route is not
 * ported.
 */

const rangeSchema = z.object({ first: z.number().int(), last: z.number().int() });

/** First and last day of a game's data. */
export type DayRange = z.infer<typeof rangeSchema>;

const RANGES: ReadonlyMap<string, DayRange> = new Map(
  Object.entries(z.record(z.string(), rangeSchema).parse(ranges)),
);

/**
 * Finds the days of a game.
 *
 * @param game - Hub id of the game.
 * @returns The game's days, or null for a game without synced data.
 */
export function dayRangeOf(game: string): DayRange | null {
  return RANGES.get(game) ?? null;
}

/**
 * The last day a player may open: today, or the last day with data for the site owner.
 *
 * @param range - The game's days, or null when unknown.
 * @param today - Today's day index.
 * @param unlocked - Whether the player is the site owner.
 * @returns The last day that opens.
 */
export function lastOpenDay(range: Readonly<DayRange> | null, today: number, unlocked: boolean): number {
  if (range === null) {
    return today;
  }
  return unlocked ? Math.max(range.last, today) : Math.min(range.last, today);
}

/**
 * The day to show for an address: the requested day when it opens, otherwise the latest day that is not ahead of
 * today (`resolveDay` of the originals).
 *
 * @param range - The game's days, or null when unknown.
 * @param requested - Day from the address, if any.
 * @param today - Today's day index.
 * @param unlocked - Whether the player is the site owner.
 * @returns The day to show.
 */
export function openDay(
  range: Readonly<DayRange> | null,
  requested: number | undefined,
  today: number,
  unlocked: boolean,
): number {
  const fallback = lastOpenDay(range, today, false);
  if (requested === undefined) {
    return fallback;
  }
  const first = range?.first ?? Number.NEGATIVE_INFINITY;
  return requested >= first && requested <= lastOpenDay(range, today, unlocked) ? requested : fallback;
}

/** Days next to the one on screen; null when a day does not open. */
export interface NeighbourDays {
  /** The day before. */
  before: number | null;
  /** The day after. */
  after: number | null;
}

/**
 * Days next to the one on screen that a player may open: the day before (not before day 0 or the first day with
 * data, as in the archive) and the day after (not after `lastOpenDay`).
 *
 * @param range - The game's days, or null when unknown.
 * @param day - Day on screen.
 * @param today - Today's day index.
 * @param unlocked - Whether the player is the site owner.
 * @returns The day before and the day after, each null when it does not open.
 */
export function neighbourDays(
  range: Readonly<DayRange> | null,
  day: number,
  today: number,
  unlocked: boolean,
): NeighbourDays {
  const first = Math.max(0, range?.first ?? 0);
  return {
    after: day + 1 <= lastOpenDay(range, today, unlocked) ? day + 1 : null,
    before: day - 1 >= first ? day - 1 : null,
  };
}
