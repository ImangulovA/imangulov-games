import { z } from "zod";

import { mergeLegacy, readAllLegacy } from "@/lib/legacy/games";
import { LEGACY_ADAPTERS } from "@/lib/legacy/index";

const STORAGE_KEY = "games_preview_v1";

const entrySchema = z.object({
  /** Active play time in ms (`src/lib/game/timer.ts`); missing in days saved before the timer. */
  elapsedMs: z.number().optional(),
  finished: z.boolean(),
  state: z.json(),
  summary: z.string(),
});

const progressSchema = z.object({
  days: z.record(z.string(), z.record(z.string(), entrySchema)),
  /** Stamp of each legacy day already taken in, by `game:day` (see `src/lib/legacy/games.ts`). */
  legacySeen: z.record(z.string(), z.number()).default({}),
  rulesSeen: z.array(z.string()),
});

/** What the player did on one day of one game. */
export type DayEntry = z.infer<typeof entrySchema>;
/** Progress in every game other than Которыб, kept in this browser. */
export type Progress = z.infer<typeof progressSchema>;

/**
 * Creates the progress of a first-time visitor.
 *
 * @returns Empty progress.
 */
export function emptyProgress(): Progress {
  return { days: {}, legacySeen: {}, rulesSeen: [] };
}

/**
 * Reads the saved progress from this browser, taking in days the original game apps saved here
 * (`<legacy id>_day<N>`), so returning players keep their history.
 *
 * @returns Saved progress, or empty progress when nothing valid is saved.
 */
export function loadProgress(): Progress {
  return mergeLegacy(loadOwnProgress(), readAllLegacy(LEGACY_ADAPTERS), LEGACY_ADAPTERS);
}

function loadOwnProgress(): Progress {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = progressSchema.safeParse(JSON.parse(saved));
      if (parsed.success) {
        return parsed.data;
      }
    }
  } catch {
    return emptyProgress();
  }
  return emptyProgress();
}

/**
 * Saves the progress in this browser; private mode silently keeps it in memory only.
 *
 * @param progress - Progress to save.
 */
export function saveProgress(progress: Readonly<Progress>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    /* Storage is unavailable: the game still works for this visit. */
  }
}

/**
 * Finds what the player did on a day of a game.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param day - Day index.
 * @returns The entry, or null when the day was never opened.
 */
export function entryOf(progress: Readonly<Progress>, game: string, day: number): DayEntry | null {
  return progress.days[game]?.[String(day)] ?? null;
}

/**
 * Counts the days of a game the player has opened in this browser, old-design and account days included.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @returns Number of days with any play.
 */
export function playedDaysOf(progress: Readonly<Progress>, game: string): number {
  return Object.keys(progress.days[game] ?? {}).length;
}

/**
 * Stores what the player did on a day of a game.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param day - Day index.
 * @param entry - The entry, or null to forget the day.
 * @returns New progress.
 */
export function withEntry(
  progress: Readonly<Progress>,
  game: string,
  day: number,
  entry: DayEntry | null,
): Progress {
  const key = String(day);
  const kept = Object.entries(progress.days[game] ?? {}).filter(([saved]) => saved !== key);
  const days = Object.fromEntries(entry === null ? kept : [...kept, [key, entry]]);
  return { ...progress, days: { ...progress.days, [game]: days } };
}

/**
 * Counts the finished days in a row ending today (or yesterday, when today is not finished yet). Days taken by
 * score while a part is still open (Кругозор with six orbs) count as finished.
 *
 * @param progress - Saved progress.
 * @param game - Game id.
 * @param today - Today's day index.
 * @param taken - Unfinished days taken by score (`useTakenDays`).
 * @returns Length of the current streak.
 */
export function streakOf(
  progress: Readonly<Progress>,
  game: string,
  today: number,
  taken: ReadonlySet<number> = new Set(),
): number {
  const done = (day: number): boolean => taken.has(day) || entryOf(progress, game, day)?.finished === true;
  let day = done(today) ? today : today - 1;
  let streak = 0;
  while (done(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
