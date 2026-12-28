import { z } from "zod";

import { boardHelpSchema } from "@/lib/games/board-help";
import type { KakuroTarget, KakuroTask } from "@/lib/tutorial";

const clueSchema = z.object({ down: z.number().nullable(), right: z.number().nullable() });
/** A clue cell: the sum of the run to the right and the sum of the run down, either may be missing. */
export type KakuroClue = z.infer<typeof clueSchema>;

/** One cell of a puzzle: null is a plain black cell, 0 a white cell to fill, an object a clue cell. */
const cellSchema = z.union([z.null(), z.literal(0), clueSchema]);
export type KakuroCell = z.infer<typeof cellSchema>;

/** The cells of a puzzle, row by row. */
export type KakuroCells = ReadonlyArray<ReadonlyArray<KakuroCell>>;

/** One day of Kakuro, as in the logic-puzzles sandbox (`kakuro/daily/schedule.json`). */
export const kakuroDaySchema = z.object({
  cells: z.array(z.array(cellSchema)),
  cols: z.number().int().positive(),
  day: z.number().int(),
  difficulty: z.string(),
  id: z.string(),
  rows: z.number().int().positive(),
  solution: z.array(z.array(z.number().int().nullable())),
});
export type KakuroDay = z.infer<typeof kakuroDaySchema>;

/** What the player wrote: a digit (0 for none) and pencil marks (digits in order) in every cell. */
export const kakuroStateSchema = z.object({
  done: z.boolean(),
  help: boardHelpSchema.exactOptional(),
  marks: z.array(z.array(z.string())),
  vals: z.array(z.array(z.number().int().min(0).max(9))),
});
export type KakuroState = z.infer<typeof kakuroStateSchema>;

/** A run: white cells in a row to the right of a clue or in a column below it. */
export interface KakuroRun {
  /** The cells, as row and column. */
  cells: ReadonlyArray<readonly [number, number]>;
  /** The sum the digits must give. */
  sum: number;
}

/** How far the player is: cells in conflict and runs filled right. */
export interface KakuroStatus {
  /** Cells that repeat a digit of their run or sit in a full run with a wrong sum. */
  bad: number;
  /** Runs that are full and have no cell in conflict. */
  good: number;
}

const DIGITS = 9;

/**
 * Names a cell.
 *
 * @param row - Row.
 * @param col - Column.
 * @returns Key such as `2,3`.
 */
export function kakuroKey(row: number, col: number): string {
  return `${String(row)},${String(col)}`;
}

/**
 * Tells whether a cell is a white cell to fill.
 *
 * @param cells - The puzzle.
 * @param row - Row.
 * @param col - Column.
 * @returns True for a white cell.
 */
export function isWhite(cells: KakuroCells, row: number, col: number): boolean {
  return cells[row]?.[col] === 0;
}

function walk(
  cells: KakuroCells,
  start: readonly [number, number],
  step: readonly [number, number],
): KakuroRun["cells"] {
  const run: Array<readonly [number, number]> = [];
  let [row, col] = [start[0] + step[0], start[1] + step[1]];
  while (isWhite(cells, row, col)) {
    run.push([row, col]);
    row += step[0];
    col += step[1];
  }
  return run;
}

/**
 * Finds every run of a puzzle, the way the sandbox builds them: from each clue to the right and down.
 *
 * @param cells - The puzzle.
 * @returns Runs.
 */
export function kakuroRuns(cells: KakuroCells): Array<KakuroRun> {
  const runs: Array<KakuroRun> = [];
  for (const [row, line] of cells.entries()) {
    for (const [col, cell] of line.entries()) {
      if (cell !== null && cell !== 0) {
        if (cell.right !== null) {
          runs.push({ cells: walk(cells, [row, col], [0, 1]), sum: cell.right });
        }
        if (cell.down !== null) {
          runs.push({ cells: walk(cells, [row, col], [1, 0]), sum: cell.down });
        }
      }
    }
  }
  return runs;
}

function valueAt(
  vals: ReadonlyArray<ReadonlyArray<number>>,
  cell: readonly [number, number],
): number {
  return vals[cell[0]]?.[cell[1]] ?? 0;
}

/**
 * Finds the cells in conflict: a digit repeated inside a run, or every cell of a full run whose digits miss its sum.
 *
 * @param cells - The puzzle.
 * @param vals - Digits written, 0 for an empty cell.
 * @returns Keys of the cells in conflict.
 */
export function kakuroConflicts(
  cells: KakuroCells,
  vals: ReadonlyArray<ReadonlyArray<number>>,
): Set<string> {
  const bad = new Set<string>();
  for (const run of kakuroRuns(cells)) {
    const seen = new Map<number, Array<readonly [number, number]>>();
    let total = 0;
    let full = true;
    for (const cell of run.cells) {
      const value = valueAt(vals, cell);
      if (value === 0) {
        full = false;
      } else {
        total += value;
        seen.set(value, [...(seen.get(value) ?? []), cell]);
      }
    }
    for (const same of seen.values()) {
      if (same.length > 1) {
        for (const [row, col] of same) {
          bad.add(kakuroKey(row, col));
        }
      }
    }
    if (full && total !== run.sum) {
      for (const [row, col] of run.cells) {
        bad.add(kakuroKey(row, col));
      }
    }
  }
  return bad;
}

/**
 * Counts the cells in conflict and the runs filled right, for the mascot.
 *
 * @param cells - The puzzle.
 * @param vals - Digits written.
 * @returns Status.
 */
export function kakuroStatus(
  cells: KakuroCells,
  vals: ReadonlyArray<ReadonlyArray<number>>,
): KakuroStatus {
  const bad = kakuroConflicts(cells, vals);
  const good = kakuroRuns(cells).filter((run) =>
    run.cells.every((cell) => valueAt(vals, cell) !== 0 && !bad.has(kakuroKey(cell[0], cell[1]))),
  ).length;
  return { bad: bad.size, good };
}

/**
 * Tells whether a grid is solved by the rules: every white cell holds a digit 1-9, no run repeats a digit and every
 * run gives its sum. The stored solution is not consulted.
 *
 * @param cells - The puzzle.
 * @param vals - Digits written.
 * @returns True when solved.
 */
export function isKakuroSolved(
  cells: KakuroCells,
  vals: ReadonlyArray<ReadonlyArray<number>>,
): boolean {
  for (const [row, line] of cells.entries()) {
    for (const [col, cell] of line.entries()) {
      const value = vals[row]?.[col] ?? 0;
      if (cell === 0 && (value < 1 || value > DIGITS)) {
        return false;
      }
    }
  }
  return kakuroConflicts(cells, vals).size === 0;
}

/**
 * Starts a day: no digits and no marks.
 *
 * @param day - The puzzle.
 * @returns Empty state.
 */
export function newKakuroState(day: Readonly<Pick<KakuroDay, "cols" | "rows">>): KakuroState {
  return {
    done: false,
    marks: Array.from({ length: day.rows }, () => Array.from({ length: day.cols }, () => "")),
    vals: Array.from({ length: day.rows }, () => Array.from({ length: day.cols }, () => 0)),
  };
}

/**
 * Tells whether a saved state belongs to a puzzle of this size.
 *
 * @param state - Saved state.
 * @param day - The puzzle.
 * @returns True when every row and column is there.
 */
export function fitsDay(
  state: Readonly<KakuroState>,
  day: Readonly<Pick<KakuroDay, "cols" | "rows">>,
): boolean {
  const sized = (grid: ReadonlyArray<ReadonlyArray<unknown>>): boolean =>
    grid.length === day.rows && grid.every((line) => line.length === day.cols);
  return sized(state.vals) && sized(state.marks);
}

function withCell(
  state: Readonly<KakuroState>,
  cell: readonly [number, number],
  value: number,
  marks: string,
): KakuroState {
  const [row, col] = cell;
  return {
    ...state,
    marks: state.marks.map((line, r) =>
      r === row ? line.map((each, c) => (c === col ? marks : each)) : line,
    ),
    vals: state.vals.map((line, r) =>
      r === row ? line.map((each, c) => (c === col ? value : each)) : line,
    ),
  };
}

/**
 * Writes a digit in a white cell; its pencil marks go, as in the sandbox.
 *
 * @param cells - The puzzle.
 * @param state - Current state.
 * @param move - Row, column and digit 1-9.
 * @returns New state, or the same one when the cell is not white.
 */
export function enterDigit(
  cells: KakuroCells,
  state: Readonly<KakuroState>,
  move: readonly [row: number, col: number, digit: number],
): KakuroState {
  const [row, col, digit] = move;
  if (!isWhite(cells, row, col) || digit < 1 || digit > DIGITS) {
    return state;
  }
  return withCell(state, [row, col], digit, "");
}

/**
 * Toggles a pencil mark in a white cell; the cell's digit goes, as in the sandbox.
 *
 * @param cells - The puzzle.
 * @param state - Current state.
 * @param move - Row, column and digit 1-9.
 * @returns New state, or the same one when the cell is not white.
 */
export function toggleMark(
  cells: KakuroCells,
  state: Readonly<KakuroState>,
  move: readonly [row: number, col: number, digit: number],
): KakuroState {
  const [row, col, digit] = move;
  if (!isWhite(cells, row, col) || digit < 1 || digit > DIGITS) {
    return state;
  }
  const mark = String(digit);
  const before = state.marks[row]?.[col] ?? "";
  const marks = before.includes(mark)
    ? before.replace(mark, "")
    : [...before.split(""), mark].toSorted().join("");
  return withCell(state, [row, col], 0, marks);
}

/**
 * Clears a white cell: digit and marks.
 *
 * @param cells - The puzzle.
 * @param state - Current state.
 * @param cell - Row and column.
 * @returns New state, or the same one when the cell is not white.
 */
export function eraseCell(
  cells: KakuroCells,
  state: Readonly<KakuroState>,
  cell: readonly [number, number],
): KakuroState {
  if (!isWhite(cells, cell[0], cell[1])) {
    return state;
  }
  return withCell(state, cell, 0, "");
}

/**
 * Finds the white cell an arrow key moves to: the next one in that direction, skipping clue and black cells.
 *
 * @param cells - The puzzle.
 * @param from - Selected cell.
 * @param step - Row and column step, such as `[0, 1]` for right.
 * @returns The cell, or null at the edge.
 */
export function nextWhite(
  cells: KakuroCells,
  from: readonly [number, number],
  step: readonly [number, number],
): [number, number] | null {
  let [row, col] = [from[0] + step[0], from[1] + step[1]];
  while (row >= 0 && col >= 0 && row < cells.length && col < (cells[0]?.length ?? 0)) {
    if (isWhite(cells, row, col)) {
      return [row, col];
    }
    row += step[0];
    col += step[1];
  }
  return null;
}

/**
 * Finds the first white cell, row by row, to select when a board opens.
 *
 * @param cells - The puzzle.
 * @returns The cell, or null when there is none.
 */
export function firstWhite(cells: KakuroCells): [number, number] | null {
  for (const [row, line] of cells.entries()) {
    const col = line.indexOf(0);
    if (col !== -1) {
      return [row, col];
    }
  }
  return null;
}

/** Where a lesson board stands: the digits, the marks, the trial cells and how many targets are done. */
export interface KakuroLessonState {
  /** Digits, 0 for none. */
  vals: ReadonlyArray<ReadonlyArray<number>>;
  /** Pencil marks. */
  marks: ReadonlyArray<ReadonlyArray<string>>;
  /** Keys of the cells filled during a trial; drawn apart. */
  probe: ReadonlyArray<string>;
  /** Targets done. */
  done: number;
}

/**
 * Sets up a lesson board: the grey given digits and the step's pencil marks.
 *
 * @param task - The lesson step.
 * @returns Lesson state.
 */
export function kakuroLessonStart(task: Readonly<KakuroTask>): KakuroLessonState {
  const rows = task.cells.length;
  const cols = task.cells[0]?.length ?? 0;
  const vals = Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
  for (const [row, col, digit] of task.givens) {
    const line = vals[row];
    if (line !== undefined) {
      line[col] = digit;
    }
  }
  const marks = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_cell, col) => task.marks[kakuroKey(row, col)] ?? ""),
  );
  return { done: 0, marks, probe: [], vals };
}

/**
 * Tells whether a lesson cell holds a printed digit.
 *
 * @param task - The lesson step.
 * @param row - Row.
 * @param col - Column.
 * @returns True for a given cell.
 */
export function isLessonGiven(task: Readonly<KakuroTask>, row: number, col: number): boolean {
  return task.givens.some(([r, c]) => r === row && c === col);
}

/** What a digit did in a lesson. */
export type KakuroLessonOutcome = "right" | "wrong" | "done";

/** The lesson after a digit: the new state, what happened and the target the digit was aimed at. */
export interface KakuroLessonMove {
  /** Lesson state after the digit. */
  state: KakuroLessonState;
  /** What the digit did. */
  outcome: KakuroLessonOutcome;
  /** The target, or null when the step had none left. */
  target: KakuroTarget | null;
}

/**
 * Enters a digit in the highlighted cell of a lesson, as the sandbox does: a wrong digit changes nothing; the right one
 * is written, a trial cell is remembered, and a reset target wipes the trial digits and brings their marks back.
 *
 * @param task - The lesson step.
 * @param state - Lesson state.
 * @param digit - Digit 1-9.
 * @returns New state and what happened; `done` when the step has no target left before the digit.
 */
export function kakuroLessonEnter(
  task: Readonly<KakuroTask>,
  state: Readonly<KakuroLessonState>,
  digit: number,
): KakuroLessonMove {
  const target = task.targets[state.done];
  if (target === undefined) {
    return { outcome: "done", state, target: null };
  }
  if (digit !== target.d) {
    return { outcome: "wrong", state, target };
  }
  let vals = state.vals.map((line) => [...line]);
  let marks = state.marks.map((line) => [...line]);
  let probe = [...state.probe];
  if (target.reset === true) {
    for (const key of probe) {
      const [row = 0, col = 0] = key.split(",").map(Number);
      vals = vals.map((line, r) =>
        r === row ? line.map((each, c) => (c === col ? 0 : each)) : line,
      );
      marks = marks.map((line, r) =>
        r === row ? line.map((each, c) => (c === col ? (task.marks[key] ?? "") : each)) : line,
      );
    }
    probe = [];
  } else if (target.probe === true) {
    probe.push(kakuroKey(target.r, target.c));
  }
  const line = vals[target.r];
  const markLine = marks[target.r];
  if (line !== undefined && markLine !== undefined) {
    line[target.c] = digit;
    markLine[target.c] = "";
  }
  return { outcome: "right", state: { done: state.done + 1, marks, probe, vals }, target };
}
