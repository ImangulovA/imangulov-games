import type { z } from "zod";

import { helpResult, NO_HELP } from "@/lib/games/board-help";
import type { BoardHelp } from "@/lib/games/board-help";
import { akariStateSchema } from "@/lib/games/akari";
import { kakuroStateSchema } from "@/lib/games/kakuro";
import { nurikabeStateSchema } from "@/lib/games/nurikabe";
import { starStateSchema } from "@/lib/games/star-battle";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

/** A saved board: any JSON object with the solved flag. */
type BoardState = { done: boolean } & Record<string, LegacyJson>;

/**
 * Akari, Какуро, Нурикабэ and Star Battle were born in this app (the logic-puzzles sandbox kept no days), so there are
 * no old days to take in. Like troix (`./troix.ts`), each adapter only writes the shared day record (`<id>_day<N>`)
 * that the results table and the account sync read; its state is this app's state as is.
 *
 * @param game - Game id in this app, also the localStorage namespace and the table's game key.
 * @param schema - The game's state schema.
 * @returns The adapter.
 */
function boardLegacy(game: string, schema: z.ZodType<BoardState>): LegacyAdapter {
  return {
    game,
    legacyId: game,
    toEntry: (record) => {
      const parsed = schema.safeParse(record.state ?? {});
      if (!parsed.success) {
        return null;
      }
      const finished = record.finished === true || parsed.data.done;
      const state: BoardState = { ...parsed.data, done: finished };
      return { finished, state, summary: finished ? "✓" : "" };
    },
    toLegacy: (state, finished, result) => {
      const parsed = schema.safeParse(state);
      return parsed.success ? { result: finished ? result : null, state: parsed.data } : null;
    },
  };
}

/** A day of a logic board as the result blob needs it. */
interface BoardDay {
  difficulty: string;
  rows?: number;
  cols?: number;
  size?: number;
}

/**
 * Builds the result blob of a solved day (without `ms`): `{ won, tier, size }`, as troix, plus `checks` and `opens`
 * when hints were taken (`src/lib/games/board-help.ts`). These games have no giving up, so a finished day is always
 * won; the table ranks them by time plus the hints' cost.
 *
 * @param day - The day played.
 * @param help - The hints taken; none when left out.
 * @returns The result blob.
 */
export function boardLegacyResult(day: Readonly<BoardDay>, help?: Readonly<BoardHelp>): LegacyJson {
  const rows = day.rows ?? day.size ?? 0;
  const cols = day.cols ?? day.size ?? 0;
  return {
    size: `${String(rows)}×${String(cols)}`,
    tier: day.difficulty,
    won: true,
    ...helpResult(help ?? NO_HELP),
  };
}

export const akariLegacy = boardLegacy("akari", akariStateSchema);
export const kakuroLegacy = boardLegacy("kakuro", kakuroStateSchema);
export const nurikabeLegacy = boardLegacy("nurikabe", nurikabeStateSchema);
export const starBattleLegacy = boardLegacy("star-battle", starStateSchema);
