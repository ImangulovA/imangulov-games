import { z } from "zod";

import { boardHelpSchema } from "@/lib/games/board-help";
import { cellKey } from "@/lib/games/train-tracks";

/**
 * Nurikabe, ported from the logic-puzzles sandbox (`logic-puzzles/nurikabe/index.html`, rules in its `RULES.md`):
 * paint a connected black wall so that the white cells left form islands, one number per island and as many cells
 * as the number; no black 2x2 square.
 */

/** One day of Nurikabe, as in the sandbox's `daily/schedule.json`. */
export const nurikabeDaySchema = z.object({
  cols: z.number().int().positive(),
  day: z.number().int(),
  difficulty: z.string(),
  /** Rows of the puzzle: a digit is a number, `.` an open cell. */
  grid: z.array(z.string()),
  id: z.string(),
  rows: z.number().int().positive(),
  /** Rows of the answer: `#` black, anything else white. */
  solution: z.array(z.string()),
});
export type NurikabeDay = z.infer<typeof nurikabeDaySchema>;

/** What the player marked: black cells and cells marked white with a dot. */
export const nurikabeStateSchema = z.object({
  black: z.array(z.string()),
  done: z.boolean(),
  dot: z.array(z.string()),
  help: boardHelpSchema.exactOptional(),
});
export type NurikabeState = z.infer<typeof nurikabeStateSchema>;

/** What a cell shows. */
export type NurikabeMark = "empty" | "black" | "dot";

/** The state of an untouched day. */
export const EMPTY_NURIKABE: NurikabeState = { black: [], done: false, dot: [] };

/** The board as rows of characters: the shape of a day's `grid` and `solution`. */
export interface IslandGrid {
  rows: number;
  cols: number;
  grid: ReadonlyArray<string>;
}

/**
 * Reads the number of a cell.
 *
 * @param board - The board.
 * @param row - Row.
 * @param col - Column.
 * @returns The number, or null for an open cell.
 */
export function clueAt(board: Readonly<IslandGrid>, row: number, col: number): number | null {
  const char = board.grid[row]?.[col] ?? ".";
  return /^[1-9]$/u.test(char) ? Number(char) : null;
}

/**
 * Tells what the player has put in a cell.
 *
 * @param state - Current state.
 * @param key - Cell key.
 * @returns Its mark.
 */
export function markOf(state: Readonly<NurikabeState>, key: string): NurikabeMark {
  if (state.black.includes(key)) {
    return "black";
  }
  return state.dot.includes(key) ? "dot" : "empty";
}

function neighbours(board: Readonly<IslandGrid>, row: number, col: number): Array<[number, number]> {
  const around: Array<[number, number]> = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  return around.filter(([r, c]) => r >= 0 && c >= 0 && r < board.rows && c < board.cols);
}

/** One group of cells joined by their sides. */
interface Group {
  cells: Array<string>;
  clues: Array<number>;
}

function groups(
  board: Readonly<IslandGrid>,
  member: (row: number, col: number) => boolean,
): Array<Group> {
  const seen = new Set<string>();
  const found: Array<Group> = [];
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      if (seen.has(cellKey(row, col)) || !member(row, col)) {
        continue;
      }
      const group: Group = { cells: [], clues: [] };
      const stack: Array<[number, number]> = [[row, col]];
      seen.add(cellKey(row, col));
      while (stack.length > 0) {
        const next = stack.pop();
        if (next === undefined) {
          break;
        }
        const [r, c] = next;
        group.cells.push(cellKey(r, c));
        const clue = clueAt(board, r, c);
        if (clue !== null) {
          group.clues.push(clue);
        }
        const fresh = neighbours(board, r, c).filter(
          ([nr, nc]) => !seen.has(cellKey(nr, nc)) && member(nr, nc),
        );
        for (const [nr, nc] of fresh) {
          seen.add(cellKey(nr, nc));
          stack.push([nr, nc]);
        }
      }
      found.push(group);
    }
  }
  return found;
}

/** What the board shows about the player's marks, as the sandbox's `analyse`. */
export interface NurikabeView {
  /** Cells framed red: black 2x2 squares and islands with two numbers or more cells than their number. */
  conflicts: Set<string>;
  /** Islands of numbers and dots with exactly one number and as many cells as it says. */
  islands: number;
}

/**
 * Finds the conflicts on the board and counts the finished islands, as the sandbox does: an island here is a
 * number joined by its sides to cells marked with a dot.
 *
 * @param board - The board.
 * @param state - Current state.
 * @returns Conflicts and finished islands.
 */
export function nurikabeView(board: Readonly<IslandGrid>, state: Readonly<NurikabeState>): NurikabeView {
  const black = new Set(state.black);
  const dot = new Set(state.dot);
  const conflicts = new Set<string>();
  for (let row = 0; row < board.rows - 1; row += 1) {
    for (let col = 0; col < board.cols - 1; col += 1) {
      const square = [
        cellKey(row, col),
        cellKey(row, col + 1),
        cellKey(row + 1, col),
        cellKey(row + 1, col + 1),
      ];
      if (square.every((key) => black.has(key))) {
        for (const key of square) {
          conflicts.add(key);
        }
      }
    }
  }
  let islands = 0;
  const marked = (row: number, col: number): boolean =>
    clueAt(board, row, col) !== null || dot.has(cellKey(row, col));
  for (const group of groups(board, marked)) {
    const [clue] = group.clues;
    if (group.clues.length > 1 || (clue !== undefined && group.cells.length > clue)) {
      for (const key of group.cells) {
        conflicts.add(key);
      }
    } else if (clue !== undefined && group.cells.length === clue) {
      islands += 1;
    }
  }
  return { conflicts, islands };
}

/**
 * Checks the black cells against the rules: numbers stay white; every white island has exactly one number and as
 * many cells as it says; the black cells form one wall joined by sides; no black 2x2 square.
 *
 * @param board - The board.
 * @param blackCells - Keys of the black cells.
 * @returns True when the board is solved.
 */
export function followsRules(board: Readonly<IslandGrid>, blackCells: Iterable<string>): boolean {
  const black = new Set(blackCells);
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      if (black.has(cellKey(row, col)) && clueAt(board, row, col) !== null) {
        return false;
      }
      const square =
        row < board.rows - 1 &&
        col < board.cols - 1 &&
        [cellKey(row, col), cellKey(row, col + 1), cellKey(row + 1, col), cellKey(row + 1, col + 1)].every(
          (key) => black.has(key),
        );
      if (square) {
        return false;
      }
    }
  }
  const white = groups(board, (row, col) => !black.has(cellKey(row, col)));
  const islandsRight = white.every(
    (group) => group.clues.length === 1 && group.cells.length === group.clues[0],
  );
  const walls = groups(board, (row, col) => black.has(cellKey(row, col)));
  return islandsRight && walls.length <= 1;
}

/**
 * Reads the black cells of a day's answer.
 *
 * @param day - The day.
 * @returns Keys of the black cells.
 */
export function solutionBlack(day: Readonly<NurikabeDay>): Set<string> {
  const black = new Set<string>();
  day.solution.forEach((line, row) => {
    for (let col = 0; col < line.length; col += 1) {
      if (line.charAt(col) === "#") {
        black.add(cellKey(row, col));
      }
    }
  });
  return black;
}

function finish(board: Readonly<IslandGrid>, black: Array<string>, dot: Array<string>): NurikabeState {
  return { black, done: followsRules(board, black), dot };
}

/**
 * Puts a mark into a cell; numbers cannot be marked.
 *
 * @param state - Current state.
 * @param board - The board.
 * @param key - Cell key.
 * @param mark - The mark.
 * @returns New state.
 */
export function setMark(
  state: Readonly<NurikabeState>,
  board: Readonly<IslandGrid>,
  key: string,
  mark: NurikabeMark,
): NurikabeState {
  const [row, col] = key.split(",").map(Number);
  if (row === undefined || col === undefined || clueAt(board, row, col) !== null || markOf(state, key) === mark) {
    return state;
  }
  const black = state.black.filter((each) => each !== key);
  const dot = state.dot.filter((each) => each !== key);
  if (mark === "black") {
    black.push(key);
  } else if (mark === "dot") {
    dot.push(key);
  }
  return finish(board, black, dot);
}

/**
 * The sandbox's tap: a click turns an empty cell black, a black cell into a dot, a dot back to empty; the right
 * button (or a long press) puts a dot, or clears one.
 *
 * @param state - Current state.
 * @param board - The board.
 * @param key - Cell key.
 * @param dotOnly - Whether it is the right button or a long press.
 * @returns New state.
 */
export function cycleMark(
  state: Readonly<NurikabeState>,
  board: Readonly<IslandGrid>,
  key: string,
  dotOnly: boolean,
): NurikabeState {
  const mark = markOf(state, key);
  if (dotOnly) {
    return setMark(state, board, key, mark === "dot" ? "empty" : "dot");
  }
  const next: Record<NurikabeMark, NurikabeMark> = { black: "dot", dot: "empty", empty: "black" };
  return setMark(state, board, key, next[mark]);
}
