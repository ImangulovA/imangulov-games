import type { DayResult, ResultRow } from "@/lib/results/client";

import { pointsOf } from "./player";
import type { DayRecord, DayScore, Result } from "./player";
import type { Aggregates } from "./stats-api";

/**
 * Other players' numbers for Которыб, from the shared servers: the table of the day (`/api/results`) and the stats
 * Worker (`/agg`). Formulas follow ru-catfishing: per-article shares `app/src/routes/+page.svelte` `pctFor`, the
 * comparison `app/src/routes/stats/+page.svelte` (`relDays`, `topEasy`, `topHard`).
 */

const PERCENT = 100;
const HALVES = 2;
const MIN_COMPARED = 2;
const MIN_DAY_PLAYERS = 3;
const TOP_BEATEN = 10;
const TOP_DAYS = 5;
/** Longest time the table accepts (games-accounts `results.js` `MAX_MS`: 7 days). */
const MAX_TABLE_MS = 7 * 24 * 60 * 60 * 1000;

/** Caption of the catch column, as the original sends it. */
export const CATCH_COLUMN = "Улов";

const NEW_EMOJI = new Map<Result, string>([
  ["half", "😼"],
  ["lose", "🐠"],
  ["skip", "🐠"],
  ["win", "🐱"],
]);
const OLD_EMOJI = new Map<Result, string>([
  ["half", "🐠"],
  ["win", "🐈"],
]);
const OLD_MISS = "🐟";
const OLD_TO_NEW = new Map<string, string>([
  ["🐈", "🐱"],
  ["🐟", "🐠"],
  ["🐠", "😼"],
]);

/**
 * Draws the catch of a day as separate emoji of this design.
 *
 * @param results - Outcome of each article.
 * @returns One emoji per article.
 */
export function catchCells(results: ReadonlyArray<Result | null>): Array<string> {
  return results.map((result) => NEW_EMOJI.get(result ?? "skip") ?? "🐠");
}

/**
 * The catch in the original's emoji (🐈 win, 🐠 half, 🐟 miss), so every row of the shared table has one format.
 *
 * @param results - Outcome of each article.
 * @returns The catch.
 */
export function legacyCatch(results: ReadonlyArray<Result | null>): string {
  return results.map((result) => OLD_EMOJI.get(result ?? "skip") ?? OLD_MISS).join("");
}

/**
 * Turns a table row's catch into this design's emoji.
 *
 * @param row - The row.
 * @returns The catch, or an empty string.
 */
export function rowCatch(row: Readonly<ResultRow>): string {
  const cell = row.cols?.[CATCH_COLUMN] ?? "";
  return Array.from(cell, (emoji) => OLD_TO_NEW.get(emoji) ?? emoji).join("");
}

/**
 * A finished day as the table takes it (ru-catfishing `app/src/lib/results.js` `submitResult`): score = points,
 * always solved. The time goes along (0 for days played before the timer) but the table still ranks by score only
 * (games-accounts `results.js`: `rucatfish` has `time: false`); it is capped at the table's 7-day limit.
 *
 * @param record - The finished day.
 * @returns The result.
 */
export function kotorybDayResult(record: Readonly<DayRecord>): DayResult {
  return {
    archive: !record.live,
    cols: { [CATCH_COLUMN]: legacyCatch(record.results) },
    ms: Math.min(Math.max(0, Math.round(record.elapsedMs ?? 0)), MAX_TABLE_MS),
    outcome: "solved",
    score: pointsOf(record.results),
  };
}

/** How the other players did on one article. */
export interface ArticleShare {
  /** Percent who guessed it. */
  win: number;
  /** Percent who claimed ½ point. */
  half: number;
  /** Players who answered. */
  players: number;
}

/**
 * Shares per article of a day.
 *
 * @param agg - The Worker's numbers.
 * @param day - Day index.
 * @param size - Articles in the day.
 * @returns One share per article; null where nobody answered yet.
 */
export function articleShares(
  agg: Readonly<Aggregates> | null,
  day: number,
  size: number,
): Array<ArticleShare | null> {
  const counts = agg?.puzzle[String(day)];
  return Array.from({ length: size }, (_, index) => {
    const one = counts?.[String(index)];
    if (one === undefined) {
      return null;
    }
    const players = one.win + one.half + one.miss;
    if (players === 0) {
      return null;
    }
    return {
      half: Math.round((PERCENT * one.half) / players),
      players,
      win: Math.round((PERCENT * one.win) / players),
    };
  });
}

/** One of the player's days next to everyone's. */
export interface ComparedDay {
  /** Day index. */
  index: number;
  /** The player's points. */
  points: number;
  /** Share of players who scored more, 0 to 1. */
  above: number;
  /** Everyone's average points. */
  average: number;
}

/** A day by everyone's average. */
export interface AverageDay {
  /** Day index. */
  index: number;
  /** Everyone's average points. */
  average: number;
}

/** The comparison with everyone. */
export interface Comparison {
  /** Everyone's average over all days, or null. */
  allTime: number | null;
  /** The player's days where they beat the largest share. */
  beaten: Array<ComparedDay>;
  /** Days with the highest average. */
  easy: Array<AverageDay>;
  /** Days with the lowest average. */
  hard: Array<AverageDay>;
}

function compareDay(agg: Readonly<Aggregates>, day: Readonly<DayScore>): ComparedDay | null {
  const dist = agg.dist[String(day.index)];
  if (dist === undefined) {
    return null;
  }
  const yours = Math.round(day.points * HALVES);
  let total = 0;
  let better = 0;
  let sum = 0;
  for (const [score, count] of Object.entries(dist)) {
    const halves = Number(score);
    total += count;
    sum += halves * count;
    better += halves > yours ? count : 0;
  }
  if (total < MIN_COMPARED) {
    return null;
  }
  return {
    above: better / total,
    average: sum / (HALVES * total),
    index: day.index,
    points: day.points,
  };
}

/**
 * Compares the player's days with everyone's.
 *
 * @param agg - The Worker's numbers.
 * @param days - The player's finished days.
 * @param today - Today's day index; later days are left out.
 * @returns The comparison.
 */
export function compare(
  agg: Readonly<Aggregates>,
  days: ReadonlyArray<DayScore>,
  today: number,
): Comparison {
  const beaten = days
    .flatMap((day) => compareDay(agg, day) ?? [])
    .toSorted((first, second) => first.above - second.above)
    .slice(0, TOP_BEATEN);
  const averages = Object.entries(agg.avgByDay).flatMap(([day, value]) => {
    const index = Number(day);
    return value.n >= MIN_DAY_PLAYERS && index <= today ? [{ average: value.avg, index }] : [];
  });
  return {
    allTime: agg.allTimeAvg,
    beaten,
    easy: averages.toSorted((first, second) => second.average - first.average).slice(0, TOP_DAYS),
    hard: averages.toSorted((first, second) => first.average - second.average).slice(0, TOP_DAYS),
  };
}
