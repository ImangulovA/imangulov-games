import { useQueries } from "@tanstack/react-query";

import { gameDayQuery } from "@/lib/games/day-data";
import { dayWon, krugozorDaySchema, krugozorStateSchema } from "@/lib/games/krugozor";
import type { Progress } from "@/lib/games/progress";

const KRUGOZOR = "krugozor";

/**
 * Days of a game that are taken although not finished. Only Кругозор has them: six orbs take the day while a
 * quiz may still be open. Its day files are loaded for the unfinished days to count the orbs.
 *
 * @param game - Hub id of the game.
 * @param progress - Saved progress, or null before it is read.
 * @returns Indexes of such days; empty for every other game.
 */
export function useTakenDays(game: string, progress: Readonly<Progress> | null): ReadonlySet<number> {
  const open: Array<{ day: number; state: unknown }> = [];
  if (game === KRUGOZOR && progress !== null) {
    for (const [key, entry] of Object.entries(progress.days[KRUGOZOR] ?? {})) {
      if (!entry.finished) {
        open.push({ day: Number(key), state: entry.state });
      }
    }
  }
  const days = useQueries({
    queries: open.map((each) => gameDayQuery(KRUGOZOR, each.day, krugozorDaySchema)),
  });
  const taken = new Set<number>();
  open.forEach((each, index) => {
    const day = days[index]?.data;
    const state = krugozorStateSchema.safeParse(each.state);
    if (day !== undefined && state.success && dayWon(day, state.data)) {
      taken.add(each.day);
    }
  });
  return taken;
}
