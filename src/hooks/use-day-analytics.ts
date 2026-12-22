import { useEffect, useRef } from "react";

import { rememberFinishedDay, track } from "@/lib/analytics";
import type { Properties } from "@/lib/analytics";
import { readLegacyDay } from "@/lib/legacy/storage";
import { blobOf } from "@/lib/results/games";
import type { ResultsGame } from "@/lib/results/games";

/** What the end of a day reports. */
export interface DayOutcome {
  /** Active play time in ms, when the game times it. */
  ms: number | null;
  /** Score by the game's rule, or null. */
  score: number | null;
  /** Solved, or given up / lost (answers shown); null or absent when the game has no such end. */
  outcome?: "solved" | "gave_up" | null;
  /** Hints taken on the day, when the game counts them. */
  hints?: number | null;
}

/**
 * Time, score, outcome and hints of a day from the original's `<legacyId>_day<N>` record, as the stats Workers get
 * them. The outcome is the plain one (answers shown or lost = `gave_up`), even where the results table counts every
 * finish as solved.
 *
 * @param spec - The game's results spec, if it has one.
 * @param day - Day index.
 * @returns Time, score, outcome and hints, null where unknown.
 */
export function dayOutcomeOf(
  spec: Readonly<ResultsGame> | undefined,
  day: number | null,
): DayOutcome {
  if (spec === undefined || day === null) {
    return { ms: null, score: null };
  }
  const record = readLegacyDay(spec.legacyId, day);
  const blob = blobOf(record?.result ?? null);
  if (blob === null) {
    return { hints: null, ms: record?.elapsedMs ?? null, outcome: null, score: null };
  }
  const reveals = blob.reveals === undefined ? null : blob.reveals.letters + blob.reveals.words;
  return {
    hints: blob.hints ?? blob.hintsUsed?.length ?? reveals,
    ms: record?.elapsedMs ?? null,
    outcome: blob.gaveUp === true || blob.won === false ? "gave_up" : "solved",
    score: spec.scoreOf(blob),
  };
}

/** Window event fired when a day is finished on this page (not when a finished day is opened again). */
export const DAY_FINISHED_EVENT = "ig:day-finished";

interface Seen {
  day: number;
  started: boolean;
  finished: boolean;
}

/**
 * Sends `day_started` and `day_finished` to PostHog when they happen on this page, and fires
 * {@link DAY_FINISHED_EVENT} on a finish: the state found on load (a day started or finished on an earlier visit)
 * is only the baseline and sends nothing.
 *
 * @param game - Hub game id.
 * @param day - Day index, or null until the day is loaded.
 * @param isToday - Whether the day is today's (false = played from the archive).
 * @param started - Whether the day is started.
 * @param finished - Whether the day is finished.
 * @param outcome - Reads time and score when the day finishes.
 * @param send - Where events go; PostHog by default.
 */
export function useDayAnalytics(
  game: string,
  day: number | null,
  isToday: boolean,
  started: boolean,
  finished: boolean,
  outcome: () => DayOutcome,
  send: (event: string, properties: Properties) => void = track,
): void {
  const seen = useRef<Seen | null>(null);
  const read = useRef(outcome);
  read.current = outcome;
  useEffect(() => {
    if (day === null) {
      seen.current = null;
      return;
    }
    const before = seen.current;
    seen.current = { day, finished, started };
    if (before?.day !== day) {
      return;
    }
    const base = { day, game, is_today: isToday };
    if (started && !before.started) {
      send("day_started", base);
    }
    if (finished && !before.finished) {
      const done = read.current();
      rememberFinishedDay(game, day);
      send("day_finished", {
        ...base,
        hints: done.hints ?? null,
        ms: done.ms,
        outcome: done.outcome ?? null,
        score: done.score,
      });
      window.dispatchEvent(new CustomEvent(DAY_FINISHED_EVENT, { detail: { day, game } }));
    }
  }, [game, day, isToday, started, finished, send]);
}
