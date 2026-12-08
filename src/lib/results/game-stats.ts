import type { Anchor } from "@/lib/game/calendar";
import type { LegacyRecord } from "@/lib/legacy/storage";
import { computeStreak, streakDaysOf } from "@/lib/legacy/streak";

import { blobOf } from "./games";
import type { ResultsGame } from "./games";

/**
 * A player's statistics in one game, ported from the originals' `platform/stats.js` `computeStats`: read from the
 * original records `<legacyId>_day<N>`, which days played here are written back to (`src/lib/legacy/games.ts`).
 */

/** One finished day. */
export interface FinishedDay {
  /** Day index. */
  idx: number;
  /** Active play time in ms, 0 when unknown. */
  ms: number;
  /** Score by the game's rule, or null. */
  score: number | null;
}

/** The numbers of the stats page. */
export interface GameStats {
  /** Days opened. */
  started: number;
  /** Days finished. */
  finished: number;
  /** finished / started. */
  finishRate: number;
  /** Current streak (`platform/streak.js`). */
  currentStreak: number;
  /** Longest streak. */
  maxStreak: number;
  /** Mean time of the finished days with a time, 0 when none. */
  avgMs: number;
  /** Shortest of those times, 0 when none. */
  bestMs: number;
  /** Mean score, or null when no finished day has a score. */
  avgScore: number | null;
  /** Best score, or null. */
  bestScore: number | null;
  /** Finished days, oldest first. */
  days: ReadonlyArray<FinishedDay>;
}

const sum = (values: ReadonlyArray<number>): number => values.reduce((total, value) => total + value, 0);

function scoreOf(spec: Readonly<ResultsGame>, record: Readonly<LegacyRecord>): number | null {
  const blob = blobOf(record.result);
  const score = blob === null ? null : spec.scoreOf(blob);
  return score !== null && Number.isFinite(score) ? score : null;
}

/**
 * Computes the stats page of a game.
 *
 * @param records - The game's original records by day.
 * @param spec - The game.
 * @param anchor - Date of day 0.
 * @param today - Today's day index.
 * @param taken - Unfinished days taken by score, counted in the streak (`useTakenDays`).
 * @returns The numbers.
 */
export function computeGameStats(
  records: ReadonlyMap<number, LegacyRecord>,
  spec: Readonly<ResultsGame>,
  anchor: Readonly<Anchor>,
  today: number,
  taken: ReadonlySet<number> = new Set(),
): GameStats {
  const started = [...records].filter(([, record]) => record.started === true);
  const finished = started
    .filter(([, record]) => record.finished === true)
    .toSorted(([first], [second]) => first - second);
  const days = finished.map(([idx, record]) => ({
    idx,
    ms: record.elapsedMs ?? 0,
    score: scoreOf(spec, record),
  }));
  const streak = computeStreak(streakDaysOf(records, anchor, taken), today);
  const times = days.flatMap((day) => (day.ms > 0 ? [day.ms] : []));
  const scores = days.flatMap((day) => (day.score === null ? [] : [day.score]));
  return {
    avgMs: times.length === 0 ? 0 : sum(times) / times.length,
    avgScore: scores.length === 0 ? null : sum(scores) / scores.length,
    bestMs: times.length === 0 ? 0 : Math.min(...times),
    bestScore: scores.length === 0 ? null : Math.max(...scores),
    currentStreak: streak.current,
    days,
    finishRate: started.length === 0 ? 0 : finished.length / started.length,
    finished: finished.length,
    maxStreak: streak.max,
    started: started.length,
  };
}
