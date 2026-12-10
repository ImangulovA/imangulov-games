import { useEffect, useState } from "react";

import { fetchResults } from "./client";
import type { ResultRow } from "./client";
import { CLUE_ORDER_COL } from "./games";

/** Fewest players with a recorded order before the line is shown. */
export const CLUE_ORDER_MIN_PLAYERS = 5;
const MAX_PAGES = 10;

/** Which clue players of a day open first and which last, on average. */
export interface ClueOrder {
  /** Clue index opened earliest on average. */
  first: number;
  /** Clue index opened latest on average. */
  last: number;
  /** Players whose full order is known. */
  players: number;
}

/**
 * Reads the hidden order column of a row: clue indices, each once, covering all `clues` clues.
 *
 * @param row - A row of the day's table.
 * @param clues - Number of clues in the day.
 * @returns The order, or null when the row has none or an incomplete one.
 */
function orderOf(row: Readonly<ResultRow>, clues: number): Array<number> | null {
  const raw = row.cols?.[CLUE_ORDER_COL];
  if (raw === undefined || raw === "") {
    return null;
  }
  const order = raw.split(",").map(Number);
  const valid =
    order.length === clues &&
    new Set(order).size === clues &&
    order.every((index) => Number.isInteger(index) && index >= 0 && index < clues);
  return valid ? order : null;
}

/**
 * Average position of each clue over the rows with a full order; the earliest and the latest win. Ties go to the
 * lower clue index.
 *
 * @param rows - Rows of the day's table.
 * @param clues - Number of clues in the day.
 * @returns The extremes, or null with fewer than {@link CLUE_ORDER_MIN_PLAYERS} usable rows.
 */
export function clueOrderOf(rows: ReadonlyArray<Readonly<ResultRow>>, clues: number): ClueOrder | null {
  const sums = Array.from({ length: clues }, () => 0);
  let players = 0;
  for (const row of rows) {
    const order = orderOf(row, clues);
    if (order === null) {
      continue;
    }
    players += 1;
    order.forEach((clue, position) => {
      sums[clue] = (sums[clue] ?? 0) + position;
    });
  }
  if (players < CLUE_ORDER_MIN_PLAYERS || clues < 2) {
    return null;
  }
  let first = 0;
  let last = 0;
  sums.forEach((sum, clue) => {
    if (sum < (sums[first] ?? 0)) {
      first = clue;
    }
    if (sum > (sums[last] ?? 0)) {
      last = clue;
    }
  });
  return first === last ? null : { first, last, players };
}

/**
 * Reads the day's table page after page (each page says where the next starts).
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param offset - Where this page starts.
 * @param pages - Pages still allowed.
 * @returns All rows read; fewer when a page fails.
 */
async function readPages(
  game: string,
  day: number,
  offset: number,
  pages: number,
): Promise<Array<ResultRow>> {
  if (pages === 0) {
    return [];
  }
  const got = await fetchResults(game, day, offset);
  if (got === null) {
    return [];
  }
  const rest = got.next === null ? [] : await readPages(game, day, got.next, pages - 1);
  return [...got.rows, ...rest];
}

/**
 * Loads the day's table and works out {@link ClueOrder}.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param clues - Number of clues in the day.
 * @returns The extremes, or null while loading, offline or with too few players.
 */
export function useClueOrder(game: string, day: number, clues: number): ClueOrder | null {
  const [found, setFound] = useState<ClueOrder | null>(null);
  useEffect(() => {
    let off = false;
    const load = async (): Promise<void> => {
      const rows = await readPages(game, day, 0, MAX_PAGES);
      if (!off) {
        setFound(clueOrderOf(rows, clues));
      }
    };
    void load();
    return () => {
      off = true;
    };
  }, [game, day, clues]);
  return found;
}
