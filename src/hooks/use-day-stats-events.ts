import { useEffect } from "react";

import { readLegacyDay } from "@/lib/legacy/storage";
import { blobOf } from "@/lib/results/games";
import type { ResultsGame } from "@/lib/results/games";
import { submitFinish, submitStart } from "@/lib/results/stats-events";

/**
 * Sends the day's events to the game's own stats Worker, as the originals' `+page.svelte` does: start when the day
 * starts, start and finish again on every visit of a finished day (the Worker and the sent flags dedupe them).
 *
 * @param spec - The game.
 * @param day - Day index, or null before it is known.
 * @param started - Whether the day was started.
 * @param finished - Whether the day is finished.
 */
export function useDayStatsEvents(
  spec: Readonly<ResultsGame> | undefined,
  day: number | null,
  started: boolean,
  finished: boolean,
): void {
  useEffect(() => {
    if (spec?.stats === undefined || spec.stats === null || day === null || !started) {
      return;
    }
    const target = { ...spec.stats, legacyId: spec.legacyId };
    void submitStart(target, day);
    if (finished) {
      const record = readLegacyDay(spec.legacyId, day);
      const blob = blobOf(record?.result ?? null);
      void submitFinish(
        target,
        day,
        record?.elapsedMs ?? 0,
        blob === null ? null : spec.scoreOf(blob),
      );
    }
  }, [spec, day, started, finished]);
}
