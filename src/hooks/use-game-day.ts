import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";

import { useAccount, useAccountSynced } from "@/hooks/use-account";
import { dayIndexSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import { makeTimer } from "@/lib/game/timer";
import { dayRangeOf, openDay } from "@/lib/games/day-ranges";
import type { PlayTimer } from "@/lib/game/timer";
import { entryOf, loadProgress, saveProgress, withEntry } from "@/lib/games/progress";
import type { DayEntry, Progress } from "@/lib/games/progress";
import { seenKey, writeBack } from "@/lib/legacy/games";
import { LEGACY_ADAPTERS } from "@/lib/legacy/index";
import type { LegacyJson } from "@/lib/legacy/storage";

export interface GameDay<State> {
  /** Today's day index, or null until the page runs in the browser. */
  day: number | null;
  /** Saved state of today, or null when the day was not started (or not read yet). */
  state: State | null;
  /** Whether today is finished. */
  finished: boolean;
  /** Whether the player has seen this game's rules. */
  rulesSeen: boolean;
  /** Whether the browser's storage has been read. */
  ready: boolean;
  /**
   * Saves the state of today; pass a summary when the day is finished, together with the original
   * app's result blob (built by the game's file in `src/lib/legacy/`). The day is also written in the
   * original format, so the old design and the account sync see it. The first save starts the play timer
   * (the originals' `onstart` on the first move) and the finishing one stops it.
   */
  save: (state: State, summary?: string, result?: LegacyJson) => void;
  /** Marks the rules as seen. */
  dismissRules: () => void;
  /** Forgets today, so it can be played again. */
  reset: () => void;
}

const jsonSchema = z.json();

/**
 * Play time to save with a day: a day finished before keeps its time; otherwise the timer starts (first move)
 * and is read, or stopped when this save finishes the day.
 *
 * @param before - The entry saved before, if any.
 * @param timer - The day's timer, or null before it is made.
 * @param finishing - Whether this save finishes the day.
 * @returns Time in ms, or undefined when unknown.
 */
function elapsedOf(
  before: Readonly<DayEntry> | null,
  timer: PlayTimer | null,
  finishing: boolean,
): number | undefined {
  if (before?.finished === true || timer === null) {
    return before?.elapsedMs;
  }
  timer.start();
  return finishing ? timer.stop() : timer.elapsed();
}

/**
 * Keeps today's state of one game in this browser.
 *
 * @param game - Game id.
 * @param anchor - Date of the game's day 0.
 * @param schema - Shape of the game's saved state.
 * @param requested - Day asked for in the address, for reviewing other days; today otherwise. A day after today
 *   opens only for the site owner (`src/lib/games/day-ranges.ts`).
 * @returns Today's day, its state and the ways to change it.
 */
export function useGameDay<State>(
  game: string,
  anchor: Readonly<Anchor>,
  schema: z.ZodType<State>,
  requested?: number,
): GameDay<State> {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const unlocked = useAccount().user?.admin === true;

  useEffect(() => {
    setProgress(loadProgress());
    setDay(openDay(dayRangeOf(game), requested, dayIndexSince(anchor, Date.now()), unlocked));
  }, [anchor, game, requested, unlocked]);

  const reload = useCallback((): void => {
    setProgress(loadProgress());
  }, []);
  useAccountSynced(reload);

  const timer = useRef<PlayTimer | null>(null);
  useEffect(() => {
    const entry = day === null ? null : entryOf(loadProgress(), game, day);
    const made = day === null ? null : makeTimer(entry?.elapsedMs ?? 0);
    if (made !== null && entry !== null && !entry.finished) {
      made.start();
    }
    timer.current = made;
    return () => {
      made?.destroy();
      timer.current = null;
    };
  }, [day, game]);

  const update = useCallback((change: (current: Progress) => Progress): void => {
    const next = change(loadProgress());
    saveProgress(next);
    setProgress(next);
  }, []);

  const save = useCallback(
    (state: State, summary?: string, result?: LegacyJson): void => {
      if (day !== null) {
        const finished = summary !== undefined;
        const entry = {
          elapsedMs: elapsedOf(entryOf(loadProgress(), game, day), timer.current, finished),
          finished,
          state: jsonSchema.parse(state),
          summary: summary ?? "",
        };
        update((current) => {
          const next = withEntry(current, game, day, entry);
          const adapter = LEGACY_ADAPTERS.find((each) => each.game === game);
          const live = day === dayIndexSince(anchor, Date.now());
          const stamp =
            adapter === undefined ? null : writeBack(adapter, day, entry, live, result ?? null);
          return stamp === null
            ? next
            : { ...next, legacySeen: { ...next.legacySeen, [seenKey(game, day)]: stamp } };
        });
      }
    },
    [anchor, day, game, update],
  );

  const reset = useCallback((): void => {
    if (day !== null) {
      timer.current?.destroy();
      timer.current = makeTimer(0);
      update((current) => withEntry(current, game, day, null));
    }
  }, [day, game, update]);

  const dismissRules = useCallback((): void => {
    update((current) =>
      current.rulesSeen.includes(game)
        ? current
        : { ...current, rulesSeen: [...current.rulesSeen, game] },
    );
  }, [game, update]);

  const entry = progress === null || day === null ? null : entryOf(progress, game, day);
  const parsed = entry === null ? null : schema.safeParse(entry.state);
  return {
    day,
    dismissRules,
    finished: entry?.finished ?? false,
    ready: progress !== null && day !== null,
    reset,
    rulesSeen: progress?.rulesSeen.includes(game) ?? false,
    save,
    state: parsed !== null && parsed.success ? parsed.data : null,
  };
}
