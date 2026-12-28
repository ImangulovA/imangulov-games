import { z } from "zod";

import { boardHelpSchema } from "@/lib/games/board-help";
import { cellKey } from "./train-tracks";

/**
 * One day of Akari, as in the sandbox `logic-puzzles/akari/daily/schedule.json`: `grid` rows use `.` for a white
 * cell, `#` for a black cell and `0`-`4` for a black cell with a number; `solution` puts `L` where the bulbs go.
 */
export const akariDaySchema = z.object({
  cols: z.number(),
  day: z.number(),
  difficulty: z.string(),
  grid: z.array(z.string()),
  id: z.string(),
  rows: z.number(),
  solution: z.array(z.string()),
});
export type AkariDay = z.infer<typeof akariDaySchema>;

/** What the player placed: bulbs and dots («no bulb here»), as cell keys. Automatic dots are never stored. */
export const akariStateSchema = z.object({
  bulbs: z.array(z.string()),
  done: z.boolean(),
  dots: z.array(z.string()),
  help: boardHelpSchema.exactOptional(),
});
export type AkariState = z.infer<typeof akariStateSchema>;

/** The player's own mark on a white cell. */
export type AkariMark = "bulb" | "dot" | "empty";

/** How a number stands: still open, reached, or broken (too many bulbs, or too few free neighbours left). */
export type ClueStatus = "open" | "full" | "bad";

/** A black cell with a number. */
export interface AkariClue {
  /** Bulbs it asks for. */
  need: number;
  /** Bulbs next to it now. */
  have: number;
  status: ClueStatus;
}

/** The board as the player sees it, everything derived from the bulbs and dots. */
export interface AkariView {
  /** Lit white cells. */
  lit: Set<string>;
  /** Bulbs that light another bulb. */
  conflict: Set<string>;
  /** Empty cells next to a number that is already reached: shown as dots, not stored. */
  auto: Set<string>;
  /** Numbers by cell key. */
  clues: Map<string, AkariClue>;
  /** Whether every white cell is lit, no bulb lights another and every number is exact. */
  solved: boolean;
}

/** A field: the `grid` rows of a day or of a lesson step. */
export type AkariGrid = ReadonlyArray<string>;

/** An empty state. */
export const EMPTY_AKARI: AkariState = { bulbs: [], done: false, dots: [] };

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const CLUE = /^[0-4]$/u;

/**
 * Tells whether a cell is a white cell of the field.
 *
 * @param grid - The field.
 * @param row - Row.
 * @param col - Column.
 * @returns True for a white cell inside the field.
 */
export function isWhite(grid: AkariGrid, row: number, col: number): boolean {
  return grid[row]?.[col] === ".";
}

/**
 * Reads the number of a black cell.
 *
 * @param grid - The field.
 * @param row - Row.
 * @param col - Column.
 * @returns The number, or null for a white cell or a black cell without one.
 */
export function clueAt(grid: AkariGrid, row: number, col: number): number | null {
  const char = grid[row]?.[col] ?? "";
  return CLUE.test(char) ? Number(char) : null;
}

/**
 * Lists every cell of a field, row by row.
 *
 * @param grid - The field.
 * @returns Position and key of each cell.
 */
function cellsOf(grid: AkariGrid): Array<{ row: number; col: number; key: string }> {
  const cols = grid[0]?.length ?? 0;
  return Array.from({ length: grid.length * cols }, (_, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    return { col, key: cellKey(row, col), row };
  });
}

/**
 * Lists the white cells next to a cell.
 *
 * @param grid - The field.
 * @param row - Row.
 * @param col - Column.
 * @returns Cell keys.
 */
function whiteAround(grid: AkariGrid, row: number, col: number): Array<string> {
  return DIRS.flatMap(([dr, dc]) =>
    isWhite(grid, row + dr, col + dc) ? [cellKey(row + dr, col + dc)] : [],
  );
}

/**
 * Lists the white cells a bulb lights in one direction, up to a black cell or the edge.
 *
 * @param grid - The field.
 * @param row - Row of the bulb.
 * @param col - Column of the bulb.
 * @param step - Direction, as a row and column step.
 * @returns Cell keys.
 */
function ray(
  grid: AkariGrid,
  row: number,
  col: number,
  step: readonly [number, number],
): Array<string> {
  const [dr, dc] = step;
  const cells: Array<string> = [];
  let r = row + dr;
  let c = col + dc;
  while (isWhite(grid, r, c)) {
    cells.push(cellKey(r, c));
    r += dr;
    c += dc;
  }
  return cells;
}

/**
 * Works out what the board shows, as `analyze()` in the sandbox: light along rows and columns up to a black cell,
 * bulbs that light each other, automatic dots around reached numbers (zeros included), the status of every number
 * and whether the field is solved.
 *
 * @param grid - The field.
 * @param bulbs - Cell keys with a bulb.
 * @param dots - Cell keys the player marked with a dot.
 * @returns The board.
 */
export function akariView(
  grid: AkariGrid,
  bulbs: ReadonlyArray<string>,
  dots: ReadonlyArray<string>,
): AkariView {
  const bulbSet = new Set(bulbs);
  const dotSet = new Set(dots);
  const cells = cellsOf(grid);
  const lit = new Set<string>();
  const conflict = new Set<string>();
  for (const { row, col, key } of cells) {
    if (!bulbSet.has(key) || !isWhite(grid, row, col)) {
      continue;
    }
    lit.add(key);
    for (const next of DIRS.flatMap((dir) => ray(grid, row, col, dir))) {
      lit.add(next);
      if (bulbSet.has(next)) {
        conflict.add(key);
        conflict.add(next);
      }
    }
  }
  const numbers = cells.flatMap(({ row, col, key }) => {
    const need = clueAt(grid, row, col);
    if (need === null) {
      return [];
    }
    const around = whiteAround(grid, row, col);
    return [{ around, have: around.filter((cell) => bulbSet.has(cell)).length, key, need }];
  });
  const auto = new Set<string>();
  for (const { around, have, need } of numbers) {
    if (have === need) {
      for (const cell of around.filter((each) => !bulbSet.has(each) && !dotSet.has(each))) {
        auto.add(cell);
      }
    }
  }
  const clues = new Map<string, AkariClue>();
  for (const { around, have, key, need } of numbers) {
    const free = around.filter((cell) => !dotSet.has(cell) && !auto.has(cell)).length;
    let status: ClueStatus = have === need ? "full" : "open";
    if (have > need || free < need) {
      status = "bad";
    }
    clues.set(key, { have, need, status });
  }
  const allLit = cells.every(({ row, col, key }) => !isWhite(grid, row, col) || lit.has(key));
  const cluesOk = numbers.every(({ have, need }) => have === need);
  return { auto, clues, conflict, lit, solved: allLit && conflict.size === 0 && cluesOk };
}

/**
 * Tells whether bulbs solve a field by the rules (every white cell lit, no bulb lights another, every number exact);
 * the day's `solution` is not consulted.
 *
 * @param grid - The field.
 * @param bulbs - Cell keys with a bulb.
 * @returns True when solved.
 */
export function isAkariSolved(grid: AkariGrid, bulbs: ReadonlyArray<string>): boolean {
  const inside = bulbs.every((key) => {
    const [row, col] = key.split(",").map(Number);
    return row !== undefined && col !== undefined && isWhite(grid, row, col);
  });
  return inside && akariView(grid, bulbs, []).solved;
}

/**
 * Reads the bulbs of a day's solution.
 *
 * @param solution - The `solution` rows.
 * @returns Cell keys with an `L`.
 */
export function solutionBulbs(solution: AkariGrid): Array<string> {
  return cellsOf(solution).flatMap(({ row, col, key }) =>
    solution[row]?.[col] === "L" ? [key] : [],
  );
}

/**
 * The player's own mark on a cell.
 *
 * @param state - The marks.
 * @param key - Cell key.
 * @returns Bulb, dot or empty.
 */
export function akariMark(state: Readonly<AkariState>, key: string): AkariMark {
  if (state.bulbs.includes(key)) {
    return "bulb";
  }
  return state.dots.includes(key) ? "dot" : "empty";
}

/**
 * Sets one white cell to a bulb, a dot or nothing; black cells stay as they are.
 *
 * @param state - The marks.
 * @param grid - The field.
 * @param key - Cell key.
 * @param mark - What the cell becomes.
 * @returns New marks; the same object when nothing changes.
 */
export function setAkariMark(
  state: Readonly<AkariState>,
  grid: AkariGrid,
  key: string,
  mark: AkariMark,
): AkariState {
  const [row, col] = key.split(",").map(Number);
  if (
    row === undefined ||
    col === undefined ||
    !isWhite(grid, row, col) ||
    akariMark(state, key) === mark
  ) {
    return state;
  }
  const bulbs = state.bulbs.filter((cell) => cell !== key);
  const dots = state.dots.filter((cell) => cell !== key);
  const next = {
    bulbs: mark === "bulb" ? [...bulbs, key] : bulbs,
    dots: mark === "dot" ? [...dots, key] : dots,
  };
  return { ...next, done: isAkariSolved(grid, next.bulbs) };
}

/**
 * A tap or left click, as in the sandbox: empty, then bulb, then dot, then empty again.
 *
 * @param state - The marks.
 * @param grid - The field.
 * @param key - Cell key.
 * @returns New marks.
 */
export function cycleAkari(state: Readonly<AkariState>, grid: AkariGrid, key: string): AkariState {
  const next: Record<AkariMark, AkariMark> = { bulb: "dot", dot: "empty", empty: "bulb" };
  return setAkariMark(state, grid, key, next[akariMark(state, key)]);
}

/**
 * A right click, as in the sandbox: a dot, or nothing when the cell already has a dot.
 *
 * @param state - The marks.
 * @param grid - The field.
 * @param key - Cell key.
 * @returns New marks.
 */
export function toggleAkariDot(
  state: Readonly<AkariState>,
  grid: AkariGrid,
  key: string,
): AkariState {
  return setAkariMark(state, grid, key, akariMark(state, key) === "dot" ? "empty" : "dot");
}
