import { z } from "zod";

import { boardHelpSchema } from "@/lib/games/board-help";
import { cellKey } from "@/lib/games/train-tracks";

/**
 * Rules of «Звёздная битва» / Star Battle, ported from the sandbox prototype
 * (`logic-puzzles/star-battle/index.html`, `Board.conflicts` and `Board.isWon`): put `stars` stars in every row,
 * column and region; no two stars touch, not even at a corner. Marks: a star, a dot («no star here») or nothing.
 * The prototype marks nothing by itself, and neither does this port (the owner chose no automatic dots).
 */

/** One day of Star Battle, as in the sandbox `daily/schedule.json`. */
export const starDaySchema = z.object({
  day: z.number().int(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  id: z.string(),
  /** One string per row; letters name the regions (`A` is region 0). */
  regions: z.array(z.string()),
  size: z.number().int().positive(),
  /** One string per row: `*` a star, `.` no star. */
  solution: z.array(z.string()),
  stars: z.number().int().positive(),
});
export type StarDay = z.infer<typeof starDaySchema>;

/** What the player marked: one string per row, `*` a star, `x` a dot, `.` nothing. */
export const starStateSchema = z.object({
  done: z.boolean(),
  help: boardHelpSchema.exactOptional(),
  marks: z.array(z.string()),
});
export type StarState = z.infer<typeof starStateSchema>;

/** A mark on a cell. */
export type StarMark = "empty" | "star" | "dot";

/** The part of a puzzle the rules read: regions and stars per line. */
export interface StarRules {
  regions: ReadonlyArray<string>;
  stars: number;
}

const CHAR: Readonly<Record<StarMark, string>> = { dot: "x", empty: ".", star: "*" };
const REGION_BASE = 65;

/**
 * Reads the mark of a cell from rows of marks; anything other than `*` and `x` is empty (the lesson boards use `_`).
 *
 * @param marks - Rows of marks.
 * @param row - Row.
 * @param col - Column.
 * @returns The mark.
 */
export function markAt(marks: ReadonlyArray<string>, row: number, col: number): StarMark {
  const char = marks[row]?.[col];
  if (char === "*") {
    return "star";
  }
  return char === "x" ? "dot" : "empty";
}

/**
 * Names the region of every cell.
 *
 * @param regions - One string per row.
 * @returns Region index per cell, row by row.
 */
export function regionGrid(regions: ReadonlyArray<string>): Array<Array<number>> {
  return regions.map((line) =>
    Array.from({ length: line.length }, (_, col) => (line.codePointAt(col) ?? REGION_BASE) - REGION_BASE),
  );
}

/**
 * Creates empty marks for a board.
 *
 * @param size - Side of the board.
 * @returns Rows of `.`.
 */
export function emptyMarks(size: number): Array<string> {
  return Array.from({ length: size }, () => CHAR.empty.repeat(size));
}

/**
 * Creates the state of an untouched day.
 *
 * @param day - The day.
 * @returns Fresh state.
 */
export function newStarState(day: Pick<StarDay, "size">): StarState {
  return { done: false, marks: emptyMarks(day.size) };
}

/**
 * Puts a mark on a cell.
 *
 * @param marks - Rows of marks.
 * @param cell - Row and column.
 * @param mark - The new mark.
 * @returns New rows of marks.
 */
export function withMark(
  marks: ReadonlyArray<string>,
  cell: readonly [number, number],
  mark: StarMark,
): Array<string> {
  const [row, col] = cell;
  return marks.map((line, index) =>
    index === row ? `${line.slice(0, col)}${CHAR[mark]}${line.slice(col + 1)}` : line,
  );
}

/**
 * The next mark of a tap, as in the prototype (`cycle`): nothing, star, dot, nothing again.
 *
 * @param mark - Current mark.
 * @returns Next mark.
 */
export function cycledMark(mark: StarMark): StarMark {
  if (mark === "empty") {
    return "star";
  }
  return mark === "star" ? "dot" : "empty";
}

/**
 * The mark of a right click or long press, as in the prototype (`dotToggle`): a dot, or nothing on a dot.
 *
 * @param mark - Current mark.
 * @returns Next mark.
 */
export function dottedMark(mark: StarMark): StarMark {
  return mark === "dot" ? "empty" : "dot";
}

/** Stars of a board grouped by line, and the cells that break a rule. */
export interface StarCheck {
  /** Stars per row. */
  rows: Array<number>;
  /** Stars per column. */
  cols: Array<number>;
  /** Stars per region. */
  regions: Array<number>;
  /** Keys of the stars that touch another star or stand in a line with too many stars. */
  bad: Set<string>;
}

/**
 * Counts the stars of every row, column and region and finds the conflicts the prototype paints red: stars that
 * touch, even diagonally, and every star of a line holding more stars than allowed.
 *
 * @param rules - Regions and stars per line.
 * @param marks - Rows of marks.
 * @returns Counts and conflicts.
 */
export function checkStars(rules: Readonly<StarRules>, marks: ReadonlyArray<string>): StarCheck {
  const size = rules.regions.length;
  const region = regionGrid(rules.regions);
  const stars: Array<readonly [number, number, number]> = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (markAt(marks, row, col) === "star") {
        stars.push([row, col, region[row]?.[col] ?? -1]);
      }
    }
  }
  const zero = (): Array<number> => Array.from({ length: size }, () => 0);
  const rows = zero();
  const cols = zero();
  const regions = zero();
  for (const [row, col, area] of stars) {
    rows[row] = (rows[row] ?? 0) + 1;
    cols[col] = (cols[col] ?? 0) + 1;
    regions[area] = (regions[area] ?? 0) + 1;
  }
  const bad = new Set<string>();
  for (const [index, [row, col, area]] of stars.entries()) {
    const touches = stars.some(
      ([otherRow, otherCol], other) =>
        other !== index && Math.abs(otherRow - row) <= 1 && Math.abs(otherCol - col) <= 1,
    );
    const crowded =
      (rows[row] ?? 0) > rules.stars ||
      (cols[col] ?? 0) > rules.stars ||
      (regions[area] ?? 0) > rules.stars;
    if (touches || crowded) {
      bad.add(cellKey(row, col));
    }
  }
  return { bad, cols, regions, rows };
}

/**
 * Tells whether the marks solve the puzzle by its rules (the prototype's `isWon`): no conflicts and exactly `stars`
 * stars in every row, column and region. Dots do not matter.
 *
 * @param rules - Regions and stars per line.
 * @param marks - Rows of marks.
 * @returns True when solved.
 */
export function isStarSolved(rules: Readonly<StarRules>, marks: ReadonlyArray<string>): boolean {
  const check = checkStars(rules, marks);
  const full = (counts: ReadonlyArray<number>): boolean =>
    counts.every((count) => count === rules.stars);
  return check.bad.size === 0 && full(check.rows) && full(check.cols) && full(check.regions);
}

/**
 * Puts a mark on a cell of the day; a solved day stays as it is.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param cell - Row and column.
 * @param mark - The new mark.
 * @returns New state.
 */
export function markStar(
  state: Readonly<StarState>,
  day: Readonly<StarRules>,
  cell: readonly [number, number],
  mark: StarMark,
): StarState {
  if (state.done || markAt(state.marks, cell[0], cell[1]) === mark) {
    return state;
  }
  const marks = withMark(state.marks, cell, mark);
  return { done: isStarSolved(day, marks), marks };
}

/**
 * The day's stars as marks, for tests and review tools.
 *
 * @param day - The day.
 * @returns Rows of marks with the solution's stars.
 */
export function solutionMarks(day: Pick<StarDay, "solution">): Array<string> {
  return day.solution.map((line) => line.replaceAll(/[^*]/gu, CHAR.empty));
}
