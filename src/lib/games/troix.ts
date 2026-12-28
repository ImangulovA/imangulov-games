import { z } from "zod";

import { boardHelpSchema } from "@/lib/games/board-help";

/** The three symbols of Troix, in the order a tap cycles through them. */
export const TROIX_MARKS = ["X", "O", "I"] as const;
/** One symbol of Troix. */
export type TroixMark = (typeof TROIX_MARKS)[number];
/** What a cell holds: a symbol or nothing (`.`). */
export type TroixCell = TroixMark | ".";

const EMPTY = ".";
const RUN = 3;
const filledRow = z.string().regex(/^[XOI]+$/u);
const anyRow = z.string().regex(/^[XOI.]+$/u);

/** One day of Troix, as in the sandbox schedule (`logic-puzzles/troix/daily/schedule.json`). */
export const troixDaySchema = z.object({
  day: z.number().int(),
  difficulty: z.string(),
  grid: z.array(anyRow).min(1),
  id: z.string(),
  size: z.number().int(),
  solution: z.array(filledRow).min(1),
});
export type TroixDay = z.infer<typeof troixDaySchema>;

/** What the player filled in: the whole grid row by row, given symbols included, `.` for an empty cell. */
export const troixStateSchema = z.object({
  done: z.boolean(),
  grid: z.array(anyRow),
  help: boardHelpSchema.exactOptional(),
});
export type TroixState = z.infer<typeof troixStateSchema>;

/**
 * Names a cell.
 *
 * @param row - Row.
 * @param col - Column.
 * @returns Key such as `2,3`.
 */
export function troixKey(row: number, col: number): string {
  return `${String(row)},${String(col)}`;
}

/**
 * Reads one cell of a grid.
 *
 * @param grid - Rows of the grid.
 * @param row - Row.
 * @param col - Column.
 * @returns The symbol, or `.` when the cell is empty or outside the grid.
 */
export function cellOf(grid: ReadonlyArray<string>, row: number, col: number): TroixCell {
  const value = grid[row]?.[col];
  return value === "X" || value === "O" || value === "I" ? value : EMPTY;
}

/**
 * Tells whether the puzzle prints a symbol in a cell; such cells cannot be changed.
 *
 * @param day - The day.
 * @param row - Row.
 * @param col - Column.
 * @returns True for a given cell.
 */
export function isGiven(day: Readonly<TroixDay>, row: number, col: number): boolean {
  return cellOf(day.grid, row, col) !== EMPTY;
}

/**
 * Creates the state of an untouched day: only the given symbols.
 *
 * @param day - The day.
 * @returns Fresh state.
 */
export function newTroixState(day: Readonly<TroixDay>): TroixState {
  return { done: false, grid: [...day.grid] };
}

function lines(grid: ReadonlyArray<string>): Array<Array<readonly [number, number]>> {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const out: Array<Array<readonly [number, number]>> = [];
  for (let row = 0; row < rows; row += 1) {
    out.push(Array.from({ length: cols }, (_, col) => [row, col] as const));
  }
  for (let col = 0; col < cols; col += 1) {
    out.push(Array.from({ length: rows }, (_, row) => [row, col] as const));
  }
  return out;
}

/**
 * Finds the cells that break a rule, the way the sandbox highlights them: three equal symbols in a row or column
 * (all three cells), and every copy of a symbol in a line that holds more than a third of that line.
 *
 * @param grid - Rows of the grid.
 * @returns Keys of the cells in conflict.
 */
export function troixConflicts(grid: ReadonlyArray<string>): Set<string> {
  const bad = new Set<string>();
  for (const line of lines(grid)) {
    for (const [row, col] of lineConflicts(grid, line)) {
      bad.add(troixKey(row, col));
    }
  }
  return bad;
}

function lineConflicts(
  grid: ReadonlyArray<string>,
  line: ReadonlyArray<readonly [number, number]>,
): Array<readonly [number, number]> {
  const values = line.map(([row, col]) => cellOf(grid, row, col));
  const out: Array<readonly [number, number]> = [];
  for (let index = 0; index + RUN - 1 < values.length; index += 1) {
    const first = values[index];
    if (first !== EMPTY && first === values[index + 1] && first === values[index + 2]) {
      out.push(...line.slice(index, index + RUN));
    }
  }
  if (line.length >= RUN && line.length % RUN === 0) {
    const quota = line.length / RUN;
    for (const mark of TROIX_MARKS) {
      const hits = line.filter((_, index) => values[index] === mark);
      if (hits.length > quota) {
        out.push(...hits);
      }
    }
  }
  return out;
}

/**
 * Counts the rows and columns that are filled and free of conflicts (the sandbox mascot cheers when it grows).
 *
 * @param grid - Rows of the grid.
 * @returns Number of finished lines.
 */
export function doneLines(grid: ReadonlyArray<string>): number {
  const bad = troixConflicts(grid);
  return lines(grid).filter((line) =>
    line.every(([row, col]) => cellOf(grid, row, col) !== EMPTY && !bad.has(troixKey(row, col))),
  ).length;
}

/**
 * Checks a grid against the rules, not against the stored solution: every cell filled, the given symbols kept, no
 * three equal symbols in a row or column, and each symbol exactly a third of every row and column.
 *
 * @param day - The day.
 * @param grid - Rows of the grid.
 * @returns True when solved.
 */
export function isTroixSolved(day: Readonly<TroixDay>, grid: ReadonlyArray<string>): boolean {
  const size = day.grid.length;
  const width = day.grid[0]?.length ?? 0;
  if (grid.length !== size || grid.some((row) => row.length !== width || row.includes(EMPTY))) {
    return false;
  }
  const keeps = day.grid.every((row, r) =>
    row.split("").every((value, c) => value === EMPTY || cellOf(grid, r, c) === value),
  );
  const balanced = lines(grid).every((line) =>
    TROIX_MARKS.every(
      (mark) => line.filter(([row, col]) => cellOf(grid, row, col) === mark).length * RUN === line.length,
    ),
  );
  return keeps && balanced && troixConflicts(grid).size === 0;
}

/**
 * Puts a symbol into a cell, or empties it; given cells and a solved day stay as they are.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param cell - Row, column and the new content.
 * @returns New state.
 */
export function setTroixCell(
  state: Readonly<TroixState>,
  day: Readonly<TroixDay>,
  cell: readonly [number, number, TroixCell],
): TroixState {
  const [row, col, value] = cell;
  const line = state.grid[row];
  if (state.done || line === undefined || col < 0 || col >= line.length || isGiven(day, row, col)) {
    return state;
  }
  if (cellOf(state.grid, row, col) === value) {
    return state;
  }
  const grid = state.grid.map((each, index) =>
    index === row ? `${each.slice(0, col)}${value}${each.slice(col + 1)}` : each,
  );
  return { done: isTroixSolved(day, grid), grid };
}

/**
 * The next content of a cell in the sandbox's cycle: X, O, I, empty; backwards for a right click or a long press.
 *
 * @param value - Current content.
 * @param backwards - Whether to step back.
 * @returns The next content.
 */
export function nextMark(value: TroixCell, backwards: boolean): TroixCell {
  const cycle: ReadonlyArray<TroixCell> = [EMPTY, ...TROIX_MARKS];
  const index = cycle.indexOf(value);
  const next = (index + (backwards ? cycle.length - 1 : 1)) % cycle.length;
  return cycle[next] ?? EMPTY;
}

/**
 * Steps a cell through X, O, I and empty, as one tap does.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param cell - Row and column.
 * @param backwards - Whether to cycle backwards.
 * @returns New state.
 */
export function cycleTroixCell(
  state: Readonly<TroixState>,
  day: Readonly<TroixDay>,
  cell: readonly [number, number],
  backwards: boolean,
): TroixState {
  const [row, col] = cell;
  return setTroixCell(state, day, [row, col, nextMark(cellOf(state.grid, row, col), backwards)]);
}

/**
 * Reads a saved state for a day: a state of another size (a changed puzzle) starts the day over.
 *
 * @param day - The day.
 * @param saved - The saved state, or null.
 * @returns The state to play.
 */
export function troixStateFor(day: Readonly<TroixDay>, saved: Readonly<TroixState> | null): TroixState {
  const fits =
    saved !== null &&
    saved.grid.length === day.grid.length &&
    saved.grid.every((row, index) => row.length === (day.grid[index]?.length ?? -1));
  if (!fits) {
    return newTroixState(day);
  }
  return saved.help === undefined
    ? { done: saved.done, grid: [...saved.grid] }
    : { done: saved.done, grid: [...saved.grid], help: saved.help };
}
