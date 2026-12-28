import { z } from "zod";

import { boardHelpSchema, helpOf, helpResult } from "@/lib/games/board-help";
import type { BoardHelp } from "@/lib/games/board-help";
import { troixStateSchema } from "@/lib/games/troix";
import type { TroixDay, TroixState } from "@/lib/games/troix";

import type { LegacyAdapter } from "./games";
import type { LegacyJson } from "./storage";

/** Saved grid in the shared day record: `{ grid, done }`, the same shape as this app's state. */
const oldStateSchema = z.looseObject({
  done: z.boolean().optional(),
  grid: z.array(z.string().regex(/^[XOI.]+$/u)).optional(),
  help: boardHelpSchema.exactOptional(),
});

/** Result blob of a finished day: `{ won, tier, size }`, like the other logic boards. */
const oldResultSchema = z.looseObject({
  won: z.boolean().optional(),
});

/**
 * Builds the result blob of a solved day (without `ms`), the shape the results table and the account sync read.
 *
 * @param state - Finished state.
 * @param day - The day played.
 * @returns The result blob `{ won, tier, size }`.
 */
export function troixLegacyResult(state: Readonly<TroixState>, day: Readonly<TroixDay>): LegacyJson {
  return {
    size: `${String(day.size)}×${String(day.size)}`,
    tier: day.difficulty,
    won: state.done,
    ...helpResult(helpOf(state)),
  };
}

/**
 * troix: the sandbox kept only a solved flag (`troix-solved`), so there are no old days to take in; the adapter writes
 * the shared day record (`troix_day<N>`) that the results table and the account sync read.
 */
/**
 * A saved Troix board: the grid, the solved flag and the hints taken, if any.
 *
 * @param done - Whether the board is solved.
 * @param grid - Rows of the grid.
 * @param help - The hints taken, if any.
 * @returns The saved state.
 */
function savedState(done: boolean, grid: Array<string>, help: BoardHelp | undefined): TroixState {
  return help === undefined ? { done, grid } : { done, grid, help };
}

export const troixLegacy: LegacyAdapter = {
  game: "troix",
  legacyId: "troix",
  toEntry: (record) => {
    const parsed = oldStateSchema.safeParse(record.state ?? {});
    const result = oldResultSchema.safeParse(record.result ?? {});
    if (!parsed.success || parsed.data.grid === undefined) {
      return null;
    }
    const finished = record.finished === true || (result.success && result.data.won === true);
    return {
      finished,
      state: savedState(finished || parsed.data.done === true, parsed.data.grid, parsed.data.help),
      summary: finished ? "✓" : "",
    };
  },
  toLegacy: (state, finished, result) => {
    const parsed = troixStateSchema.safeParse(state);
    if (!parsed.success) {
      return null;
    }
    return {
      result: finished ? result : null,
      state: savedState(parsed.data.done, parsed.data.grid, parsed.data.help),
    };
  },
};
