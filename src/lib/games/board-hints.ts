import { akariMark, isWhite as isAkariWhite, setAkariMark, solutionBulbs } from "@/lib/games/akari";
import type { AkariDay, AkariState } from "@/lib/games/akari";
import type { HelpRules } from "@/lib/games/board-help";
import { enterDigit, isWhite as isKakuroWhite } from "@/lib/games/kakuro";
import type { KakuroDay, KakuroState } from "@/lib/games/kakuro";
import { clueAt, markOf, setMark, solutionBlack } from "@/lib/games/nurikabe";
import type { NurikabeDay, NurikabeState } from "@/lib/games/nurikabe";
import { markAt, markStar } from "@/lib/games/star-battle";
import type { StarDay, StarState } from "@/lib/games/star-battle";
import { cellOf, isGiven, setTroixCell } from "@/lib/games/troix";
import type { TroixDay, TroixState } from "@/lib/games/troix";

/**
 * Reads a cell key `row,col`.
 *
 * @param key - The key.
 * @returns Row and column, or null for a key of another shape.
 */
function cellOfKey(key: string): readonly [number, number] | null {
  const [row, col, extra] = key.split(",").map(Number);
  if (row === undefined || col === undefined || extra !== undefined || !Number.isInteger(row) || !Number.isInteger(col)) {
    return null;
  }
  return [row, col];
}

/**
 * Keys of every cell of a board.
 *
 * @param rows - Rows.
 * @param cols - Columns.
 * @returns Keys `row,col`, row by row.
 */
function keysOf(rows: number, cols: number): Array<string> {
  const keys: Array<string> = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      keys.push(`${String(row)},${String(col)}`);
    }
  }
  return keys;
}

/**
 * Hints of Akari: a bulb off the answer's bulbs or a dot on one of them is a mistake; an opened cell gets a bulb or a
 * dot as the answer has it.
 *
 * @param day - The day.
 * @returns The rules.
 */
export function akariHints(day: Readonly<AkariDay>): HelpRules<AkariState> {
  const bulbs = new Set(solutionBulbs(day.solution));
  return {
    mark: (state, key) => akariMark(state, key),
    open: (state, key) => {
      const cell = cellOfKey(key);
      if (cell === null || !isAkariWhite(day.grid, cell[0], cell[1])) {
        return null;
      }
      return setAkariMark(state, day.grid, key, bulbs.has(key) ? "bulb" : "dot");
    },
    wrong: (state) => [
      ...state.bulbs.filter((key) => !bulbs.has(key)),
      ...state.dots.filter((key) => bulbs.has(key)),
    ],
  };
}

/**
 * Hints of Nurikabe: a black cell the answer has white, or a dot on a cell it has black, is a mistake; an opened cell
 * gets black or a dot.
 *
 * @param day - The day.
 * @returns The rules.
 */
export function nurikabeHints(day: Readonly<NurikabeDay>): HelpRules<NurikabeState> {
  const black = solutionBlack(day);
  return {
    mark: (state, key) => markOf(state, key),
    open: (state, key) => {
      const cell = cellOfKey(key);
      if (cell === null || cell[0] >= day.rows || cell[1] >= day.cols || clueAt(day, cell[0], cell[1]) !== null) {
        return null;
      }
      return setMark(state, day, key, black.has(key) ? "black" : "dot");
    },
    wrong: (state) => [
      ...state.black.filter((key) => !black.has(key)),
      ...state.dot.filter((key) => black.has(key)),
    ],
  };
}

/**
 * Hints of Kakuro: a digit other than the answer's is a mistake (pencil marks are not); an opened cell gets the
 * answer's digit. The board's own check sets `done` after every move.
 *
 * @param day - The day.
 * @returns The rules.
 */
export function kakuroHints(day: Readonly<KakuroDay>): HelpRules<KakuroState> {
  const answer = (row: number, col: number): number => day.solution[row]?.[col] ?? 0;
  return {
    mark: (state, key) => {
      const cell = cellOfKey(key);
      return cell === null ? "" : String(state.vals[cell[0]]?.[cell[1]] ?? 0);
    },
    open: (state, key) => {
      const cell = cellOfKey(key);
      if (cell === null || !isKakuroWhite(day.cells, cell[0], cell[1]) || answer(cell[0], cell[1]) === 0) {
        return null;
      }
      return enterDigit(day.cells, state, [cell[0], cell[1], answer(cell[0], cell[1])]);
    },
    wrong: (state) =>
      keysOf(day.rows, day.cols).filter((key) => {
        const cell = cellOfKey(key);
        if (cell === null || !isKakuroWhite(day.cells, cell[0], cell[1])) {
          return false;
        }
        const value = state.vals[cell[0]]?.[cell[1]] ?? 0;
        return value !== 0 && value !== answer(cell[0], cell[1]);
      }),
  };
}

/**
 * Hints of Star Battle: a star off the answer's stars or a dot on one of them is a mistake; an opened cell gets a
 * star or a dot.
 *
 * @param day - The day.
 * @returns The rules.
 */
export function starHints(day: Readonly<StarDay>): HelpRules<StarState> {
  const star = (row: number, col: number): boolean => day.solution[row]?.[col] === "*";
  return {
    mark: (state, key) => {
      const cell = cellOfKey(key);
      return cell === null ? "" : markAt(state.marks, cell[0], cell[1]);
    },
    open: (state, key) => {
      const cell = cellOfKey(key);
      if (cell === null || cell[0] >= day.size || cell[1] >= day.size) {
        return null;
      }
      return markStar(state, day, cell, star(cell[0], cell[1]) ? "star" : "dot");
    },
    wrong: (state) =>
      keysOf(day.size, day.size).filter((key) => {
        const cell = cellOfKey(key);
        if (cell === null) {
          return false;
        }
        const mark = markAt(state.marks, cell[0], cell[1]);
        return (mark === "star" && !star(cell[0], cell[1])) || (mark === "dot" && star(cell[0], cell[1]));
      }),
  };
}

/**
 * Hints of Troix: a symbol other than the answer's in a cell the player filled is a mistake; an opened cell gets the
 * answer's symbol. Given cells take no hints.
 *
 * @param day - The day.
 * @returns The rules.
 */
export function troixHints(day: Readonly<TroixDay>): HelpRules<TroixState> {
  return {
    mark: (state, key) => {
      const cell = cellOfKey(key);
      return cell === null ? "" : cellOf(state.grid, cell[0], cell[1]);
    },
    open: (state, key) => {
      const cell = cellOfKey(key);
      if (cell === null || cell[0] >= day.size || cell[1] >= day.size || isGiven(day, cell[0], cell[1])) {
        return null;
      }
      return setTroixCell(state, day, [cell[0], cell[1], cellOf(day.solution, cell[0], cell[1])]);
    },
    wrong: (state) =>
      keysOf(day.size, day.size).filter((key) => {
        const cell = cellOfKey(key);
        if (cell === null || isGiven(day, cell[0], cell[1])) {
          return false;
        }
        const value = cellOf(state.grid, cell[0], cell[1]);
        return value !== "." && value !== cellOf(day.solution, cell[0], cell[1]);
      }),
  };
}
