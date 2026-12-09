import { z } from "zod";

import { mergeKotorybLegacy, readKotorybLegacy, writeKotorybBack } from "@/lib/legacy/kotoryb";

import { PUZZLES_PER_DAY } from "./day";

const STORAGE_KEY = "kotoryb_preview_v2";
const HALF_POINT = 0.5;
const PAD = 2;
const RECENT_DAYS = 7;

/** Points from which a day counts as a great result and is celebrated. */
export const GREAT_SCORE = 8;

const resultSchema = z.enum(["win", "half", "lose", "skip"]);
const recordSchema = z.object({
  /** Active play time in ms (`src/lib/game/timer.ts`); missing in days finished before the timer. */
  elapsedMs: z.number().optional(),
  guesses: z.array(z.string()),
  live: z.boolean(),
  results: z.array(resultSchema.nullable()),
});
const playerSchema = z.object({
  days: z.record(z.string(), recordSchema),
  /** Stamp of each original day already taken in, by day index (see `src/lib/legacy/kotoryb.ts`). */
  legacySeen: z.record(z.string(), z.number()).default({}),
  playedDates: z.array(z.string()),
  rulesSeen: z.boolean(),
  snoozedAt: z.number().nullable(),
});

export type Result = z.infer<typeof resultSchema>;
/** What the player did on one day of the game. */
export type DayRecord = z.infer<typeof recordSchema>;
export type Player = z.infer<typeof playerSchema>;

/** Score of one finished day. */
export interface DayScore {
  /** Day index. */
  index: number;
  /** Points earned. */
  points: number;
  /** Number of articles. */
  size: number;
  /** Whether it was played on its own date rather than from the archive. */
  live: boolean;
}

export interface Stats {
  /** Finished days. */
  finished: number;
  /** Finished days in a row up to today; an unfinished today does not break it. */
  streak: number;
  /** Longest run of finished days in a row. */
  maxStreak: number;
  /** Average points per finished day. */
  average: number;
  /** Average points over the seven most recent finished days. */
  average7: number;
  /** Best score. */
  best: number;
  /** Day with the best score, earliest on a tie. */
  bestDay: DayScore | null;
  /** Day with the worst score, earliest on a tie. */
  worstDay: DayScore | null;
  /** Days with every article guessed. */
  perfect: number;
  /** Articles guessed. */
  wins: number;
  /** Articles claimed for ½ point. */
  halves: number;
  /** Articles missed or skipped. */
  misses: number;
  /** Articles in finished days. */
  answers: number;
  /** Days finished on their own date. */
  onDate: number;
  /** Days finished later, from the archive. */
  later: number;
  /** Finished days, oldest first. */
  days: Array<DayScore>;
}

/**
 * Formats a local calendar date as a sortable key.
 *
 * @param time - Time in ms since epoch.
 * @returns Key such as 2026-12-05.
 */
export function dateKey(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(PAD, "0");
  const day = String(date.getDate()).padStart(PAD, "0");
  return `${String(date.getFullYear())}-${month}-${day}`;
}

/**
 * Creates the state of a first-time player.
 *
 * @returns Empty player state.
 */
export function newPlayer(): Player {
  return {
    days: {},
    legacySeen: {},
    playedDates: [],
    rulesSeen: false,
    snoozedAt: null,
  };
}

/**
 * Creates the record of a day nobody has touched yet.
 *
 * @param live - Whether the day is being played on its own date.
 * @returns Empty record.
 */
export function emptyRecord(live: boolean): DayRecord {
  return {
    guesses: Array.from({ length: PUZZLES_PER_DAY }, () => ""),
    live,
    results: Array.from({ length: PUZZLES_PER_DAY }, () => null),
  };
}

/**
 * Finds what the player did on a day.
 *
 * @param player - Player state.
 * @param index - Day index.
 * @returns The saved record, or null when the day was never opened.
 */
export function recordOf(player: Readonly<Player>, index: number): DayRecord | null {
  return player.days[String(index)] ?? null;
}

/**
 * Reads the saved player from this browser, taking in the days the original Которыб saved here
 * (`rucatfish_day<N>`), so returning players keep their history.
 *
 * @returns Saved state, or a first-time player when nothing valid is saved.
 */
export function loadPlayer(): Player {
  return mergeKotorybLegacy(loadOwnPlayer(), readKotorybLegacy());
}

function loadOwnPlayer(): Player {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      return newPlayer();
    }
    const parsed = playerSchema.safeParse(JSON.parse(saved));
    if (parsed.success) {
      return parsed.data;
    }
  } catch {
    return newPlayer();
  }
  return newPlayer();
}

/**
 * Saves the player in this browser and writes the changed days in the original format too; private mode
 * silently keeps it in memory only.
 *
 * @param player - State to save.
 * @returns The state saved, with the stamps of the days written in the original format.
 */
export function savePlayer(player: Readonly<Player>): Player {
  const saved = writeKotorybBack(player, loadOwnPlayer());
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* Storage is unavailable: the game still works for this visit. */
  }
  return saved;
}

/**
 * Scores a day: 1 per correct answer, ½ per self-claimed one.
 *
 * @param results - Outcome of each puzzle.
 * @returns Points.
 */
export function pointsOf(results: ReadonlyArray<Result | null>): number {
  let points = 0;
  for (const result of results) {
    if (result === "win") {
      points += 1;
    } else if (result === "half") {
      points += HALF_POINT;
    }
  }
  return points;
}

/**
 * Formats points the Russian way.
 *
 * @param points - Points, whole or with a half.
 * @returns Text such as 7 or 7,5.
 */
export function formatPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(1).replace(".", ",");
}

/**
 * Tells whether every puzzle of a day has an outcome.
 *
 * @param record - Record of the day, or null when it was never opened.
 * @returns Whether the day is finished.
 */
export function isFinished(record: Readonly<DayRecord> | null): boolean {
  return record !== null && record.results.every((result) => result !== null);
}

/**
 * Tells whether a day has at least one answer.
 *
 * @param record - Record of the day, or null when it was never opened.
 * @returns Whether the day is started.
 */
export function isStarted(record: Readonly<DayRecord> | null): boolean {
  return record !== null && record.results.some((result) => result !== null);
}

function countRun(finished: ReadonlySet<number>, from: number): number {
  let run = 0;
  while (finished.has(from - run)) {
    run += 1;
  }
  return run;
}

function count(results: ReadonlyArray<Result | null>, wanted: Result): number {
  return results.filter((result) => result === wanted).length;
}

/**
 * Summarises the player's finished days the way the original project does.
 *
 * @param player - Player state.
 * @param today - Index of today's day.
 * @returns Streaks, averages, best and worst days and answer tallies.
 */
export function computeStats(player: Readonly<Player>, today: number): Stats {
  const records = Object.entries(player.days)
    .map(([key, record]) => ({ index: Number(key), record }))
    .filter((entry) => isFinished(entry.record))
    .toSorted((first, second) => first.index - second.index);
  const days = records.map(({ index, record }) => ({
    index,
    live: record.live,
    points: pointsOf(record.results),
    size: record.results.length,
  }));
  const finished = new Set(days.map((day) => day.index));
  const total = days.reduce((sum, day) => sum + day.points, 0);
  const recent = days.slice(-RECENT_DAYS);
  let bestDay: DayScore | null = null;
  let worstDay: DayScore | null = null;
  let maxStreak = 0;
  for (const day of days) {
    if (bestDay === null || day.points > bestDay.points) {
      bestDay = day;
    }
    if (worstDay === null || day.points < worstDay.points) {
      worstDay = day;
    }
    maxStreak = Math.max(maxStreak, countRun(finished, day.index));
  }
  const wins = records.reduce((sum, { record }) => sum + count(record.results, "win"), 0);
  const halves = records.reduce((sum, { record }) => sum + count(record.results, "half"), 0);
  const answers = days.reduce((sum, day) => sum + day.size, 0);
  const onDate = days.filter((day) => day.live).length;
  return {
    answers,
    average: days.length === 0 ? 0 : total / days.length,
    average7:
      recent.length === 0 ? 0 : recent.reduce((sum, day) => sum + day.points, 0) / recent.length,
    best: bestDay === null ? 0 : bestDay.points,
    bestDay,
    days,
    finished: days.length,
    halves,
    later: days.length - onDate,
    maxStreak,
    misses: answers - wins - halves,
    onDate,
    perfect: days.filter((day) => day.points === day.size).length,
    streak: countRun(finished, finished.has(today) ? today : today - 1),
    wins,
    worstDay,
  };
}
