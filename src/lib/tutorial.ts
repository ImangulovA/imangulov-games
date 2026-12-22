import { isAkariSolved } from "@/lib/games/akari";
import { markAt, withMark } from "@/lib/games/star-battle";
import { cellKey } from "@/lib/games/train-tracks";

/** A task where the player picks one option; `correct` is null when every option teaches something. */
export interface ChoiceTask {
  kind: "choice";
  /** Options to pick from. */
  options: ReadonlyArray<string>;
  /** Index of the right option, or null when any option is fine. */
  correct: number | null;
  /** What the mascot says to each option, when it differs by option. */
  replies?: ReadonlyArray<string>;
}

/** A task where the player types a short answer. */
export interface TypeTask {
  kind: "type";
  /** Label of the field. */
  label: string;
  /** Accepted answers, in any case. */
  answers: ReadonlyArray<string>;
}

/** A task on a small board: the player marks the right cells. */
export interface CellsTask {
  kind: "cells";
  /** Number of rows. */
  rows: number;
  /** Number of columns. */
  cols: number;
  /** Indexes of the cells to mark, row by row. */
  target: ReadonlyArray<number>;
  /** Cells that are marked from the start and cannot be changed. */
  fixed: ReadonlyArray<number>;
  /** Whether marked cells are drawn as railway pieces joined to their marked neighbours. */
  rails?: true;
}

/**
 * Finds the sides through which a marked cell joins its marked neighbours.
 *
 * @param task - The board.
 * @param on - Marked cells.
 * @param cell - The cell.
 * @returns Sides, among N, S, E and W.
 */
export function railSides(
  task: Readonly<CellsTask>,
  on: ReadonlyArray<number>,
  cell: number,
): Array<"N" | "S" | "E" | "W"> {
  const col = cell % task.cols;
  const sides: Array<"N" | "S" | "E" | "W"> = [];
  if (on.includes(cell - task.cols)) {
    sides.push("N");
  }
  if (on.includes(cell + task.cols)) {
    sides.push("S");
  }
  if (col > 0 && on.includes(cell - 1)) {
    sides.push("W");
  }
  if (col < task.cols - 1 && on.includes(cell + 1)) {
    sides.push("E");
  }
  return sides;
}

/**
 * Tells whether a drag on a rail board lays track (true) or erases it (false), from the first cell
 * it enters: entering a marked cell retraces the track and erases it; entering an empty cell or a
 * fixed end lays track.
 *
 * @param task - The board.
 * @param on - Marked cells.
 * @param to - Cell the pointer entered first.
 * @returns True to lay track.
 */
export function railDragAdds(
  task: Readonly<CellsTask>,
  on: ReadonlyArray<number>,
  to: number,
): boolean {
  return !on.includes(to) || task.fixed.includes(to);
}

/**
 * Applies one step of a drag on a rail board, the way the game lays rails from cell to cell: laying
 * marks both cells, erasing unmarks the cell the pointer left. Cells that are not neighbours and
 * fixed cells are left as they are.
 *
 * @param task - The board.
 * @param on - Marked cells.
 * @param step - Cell the pointer left, cell it entered, and whether the drag lays track.
 * @returns Marked cells after the step.
 */
export function railDrag(
  task: Readonly<CellsTask>,
  on: ReadonlyArray<number>,
  step: readonly [from: number, to: number, add: boolean],
): ReadonlyArray<number> {
  const [from, to, add] = step;
  const rows = Math.abs(Math.floor(from / task.cols) - Math.floor(to / task.cols));
  const cols = Math.abs((from % task.cols) - (to % task.cols));
  if (rows + cols !== 1) {
    return on;
  }
  if (add) {
    return [...new Set([...on, from, to])];
  }
  return task.fixed.includes(from) ? on : on.filter((cell) => cell !== from);
}

/** A task where the player builds a word from letter tiles. */
export interface TilesTask {
  kind: "tiles";
  /** Letters of the bank. */
  letters: ReadonlyArray<string>;
  /** The word to build. */
  answer: string;
}

/**
 * A task on a small symbol grid (Troix): the player puts a symbol in one empty cell and checks it. With `find`, every
 * empty cell of the target's row can take the symbol and none is highlighted: finding the cell is part of the task.
 */
export interface SymbolTask {
  kind: "symbol";
  /** Rows of the grid, `.` for an empty cell. */
  board: ReadonlyArray<string>;
  /** Row and column of the cell to fill. */
  target: readonly [number, number];
  /** The symbol that belongs there. */
  answer: string;
  /** Whether the player looks for the cell among the empty cells of its row. */
  find?: true;
}

/** One move of the worked solution of an Akari board: the cell and what it gets. */
export interface AkariMove {
  row: number;
  col: number;
  mark: "bulb" | "dot";
  /** Why the move is right, shown in the worked solution after the check. */
  why: string;
}

/**
 * A small Akari board: the player solves it with the game's own input and checks it; `moves` is the worked solution,
 * shown after the check and used when the lesson gives the answer away.
 */
export interface AkariTask {
  kind: "akari";
  /** The field, in the day files' notation (`.` white, `#` black, `0`-`4` numbers). */
  grid: ReadonlyArray<string>;
  /** The worked solution, move by move. */
  moves: ReadonlyArray<AkariMove>;
}

/** A solved board of the game, shown by the first step of a logic-puzzle lesson. */
export type GoalExample =
  | { kind: "symbol"; board: ReadonlyArray<string> }
  | { kind: "islands"; grid: ReadonlyArray<string>; solution: ReadonlyArray<string> }
  | { kind: "stars"; regions: ReadonlyArray<string>; marks: ReadonlyArray<string> }
  /** `solution` rows in the day files' notation, `L` for a bulb. */
  | { kind: "akari"; solution: ReadonlyArray<string> }
  | {
      kind: "kakuro";
      cells: ReadonlyArray<ReadonlyArray<null | 0 | { down: number | null; right: number | null }>>;
      /** Digits row by row, 0 where there is none. */
      vals: ReadonlyArray<ReadonlyArray<number>>;
    };

/** The first step of a logic-puzzle lesson: the rules with the words they use, and a solved board. Nothing to do. */
export interface GoalTask {
  kind: "goal";
  /** The rules, one per line; every term is explained where it first appears. */
  rules: ReadonlyArray<string>;
  /** A solved board. */
  example: GoalExample;
  /** Line under the board. */
  caption: string;
}

/** A small Nurikabe board: the player paints the wall and dots the cells kept white. */
export interface IslandsTask {
  kind: "islands";
  /** Rows of the board: a digit is a number, `#` a wall given from the start, `.` an open cell. */
  grid: ReadonlyArray<string>;
  /** Rows of the answer: `#` a wall, anything else white. */
  solution: ReadonlyArray<string>;
  /** Cells, by index row by row, that must carry a dot: the white cells the step is about. */
  dots?: ReadonlyArray<number>;
}

/** What a cell of an islands board shows. */
export type IslandCell = "empty" | "black" | "dot";

/**
 * Splits the rows of an islands board into cells, row by row (the boards are plain ASCII).
 *
 * @param rows - Rows of characters.
 * @returns One character per cell.
 */
export function islandChars(rows: ReadonlyArray<string>): Array<string> {
  return rows.flatMap((row) => Array.from({ length: row.length }, (_, col) => row.charAt(col)));
}

/**
 * Tells whether a cell of an islands board is given: a number or a wall drawn from the start.
 *
 * @param task - The board.
 * @param cell - Index of the cell, row by row.
 * @returns True when the player cannot change it.
 */
export function islandFixed(task: Readonly<IslandsTask>, cell: number): boolean {
  const char = islandChars(task.grid)[cell] ?? ".";
  return char === "#" || /\d/u.test(char);
}

/**
 * The marks an islands board starts with: the given walls.
 *
 * @param task - The board.
 * @returns A mark for every cell, row by row.
 */
export function islandStart(task: Readonly<IslandsTask>): Array<IslandCell> {
  return islandChars(task.grid).map((char) => (char === "#" ? "black" : "empty"));
}

/**
 * The marks of the answer, for the moment the lesson gives it away: the walls and the dots the step asks for.
 *
 * @param task - The board.
 * @returns A mark for every cell, row by row.
 */
export function islandAnswer(task: Readonly<IslandsTask>): Array<IslandCell> {
  return islandChars(task.solution).map((char, cell) => {
    if (char === "#") {
      return "black";
    }
    return task.dots?.includes(cell) === true ? "dot" : "empty";
  });
}

/**
 * The game's tap on a lesson board: a tap turns an empty cell black, a black cell into a dot, a dot back to empty;
 * the right button or a long press puts a dot, or clears one. Given cells stay as they are.
 *
 * @param task - The board.
 * @param marks - Current marks.
 * @param tap - Index of the cell and whether only a dot is wanted.
 * @returns Marks after the tap.
 */
export function islandTap(
  task: Readonly<IslandsTask>,
  marks: ReadonlyArray<IslandCell>,
  tap: readonly [cell: number, dotOnly: boolean],
): ReadonlyArray<IslandCell> {
  const [cell, dotOnly] = tap;
  const mark = marks[cell];
  if (mark === undefined || islandFixed(task, cell)) {
    return marks;
  }
  const cycle: Record<IslandCell, IslandCell> = { black: "dot", dot: "empty", empty: "black" };
  let next = cycle[mark];
  if (dotOnly) {
    next = mark === "dot" ? "empty" : "dot";
  }
  return marks.map((each, index) => (index === cell ? next : each));
}

/**
 * A small Star Battle board (sandbox `logic-puzzles/star-battle/onboarding.json`): the player puts the asked marks,
 * with the game's own input; other marks do not matter.
 */
export interface StarsTask {
  kind: "stars";
  /** One string per row; letters name the regions. */
  regions: ReadonlyArray<string>;
  /** Stars per row, column and region. */
  stars: number;
  /** Marks from the start, one string per row: `*` star, `x` dot, `_` nothing. */
  pre: ReadonlyArray<string>;
  /** The marks the step asks for. */
  targets: ReadonlyArray<{ row: number; col: number; mark: "star" | "dot" }>;
  /** Line under the board: how to mark, and how the lesson differs from the real puzzles. */
  note: string;
}

/**
 * The board of a Star Battle step with every asked mark in place.
 *
 * @param task - The step.
 * @returns Rows of marks.
 */
export function starsAnswer(task: Readonly<StarsTask>): ReadonlyArray<string> {
  return task.targets.reduce<ReadonlyArray<string>>(
    (marks, target) => withMark(marks, [target.row, target.col], target.mark),
    task.pre,
  );
}

/** One cell the Kakuro lesson highlights, with the digit it takes and why. */
export interface KakuroTarget {
  /** Row. */
  r: number;
  /** Column. */
  c: number;
  /** The digit. */
  d: number;
  /** Why the digit goes there; said once it is entered. */
  why: string;
  /** Said when the cell is highlighted, instead of the general prompt. */
  ask?: string;
  /** The digit is part of a trial: it is drawn apart and wiped by a reset. */
  probe?: boolean;
  /** The digit shows that the trial fails. */
  clash?: boolean;
  /** The digit ends a failed trial: the trial digits are wiped and their pencil marks come back. */
  reset?: boolean;
}

/** A Kakuro board where the player enters digits in the highlighted cells, one after another. */
export interface KakuroTask {
  kind: "kakuro";
  /** Cells: null for black, 0 for white, an object for a clue. */
  cells: ReadonlyArray<ReadonlyArray<null | 0 | { down: number | null; right: number | null }>>;
  /** Printed digits: row, column, digit. */
  givens: ReadonlyArray<readonly [number, number, number]>;
  /** Pencil marks at the start, by `row,col`. */
  marks: Readonly<Record<string, string>>;
  /** The cells to fill, in order. */
  targets: ReadonlyArray<KakuroTarget>;
}

/** One small thing the player does in a lesson. */
export type Task =
  | ChoiceTask
  | TypeTask
  | CellsTask
  | TilesTask
  | SymbolTask
  | AkariTask
  | IslandsTask
  | StarsTask
  | KakuroTask
  | GoalTask;

/** What the player did in a task. */
export type TaskInput =
  | { kind: "choice"; picked: number }
  | { kind: "type"; text: string }
  | { kind: "cells"; on: ReadonlyArray<number> }
  | { kind: "tiles"; word: string }
  | { kind: "symbol"; value: string; at: readonly [number, number] }
  | { kind: "akari"; bulbs: ReadonlyArray<string> }
  | { kind: "islands"; marks: ReadonlyArray<IslandCell> }
  | { kind: "stars"; marks: ReadonlyArray<string> }
  | { kind: "kakuro"; entered: ReadonlyArray<number> }
  | { kind: "goal" };

/** One step of a lesson. */
export interface Step {
  /** What the mascot says before the task. */
  say: string;
  /** The question above the task. */
  prompt: string;
  /** Lines shown as given facts, such as the categories of an article. */
  show?: ReadonlyArray<string>;
  /** The task. */
  task: Task;
  /** What the mascot says to a right answer. */
  good: string;
  /** What the mascot says to a wrong answer: a hint, never a scolding. */
  bad: string;
}

/** The interactive «Как играть» of one game. */
export interface Lesson {
  /** Steps, in order. */
  steps: ReadonlyArray<Step>;
}

/** Wrong tries after which the lesson shows the answer itself. */
export const MISSES_BEFORE_ANSWER = 2;

/**
 * Makes typed text comparable: case, «ё» and extra spaces do not matter.
 *
 * @param text - Typed text.
 * @returns Comparable text.
 */
export function plain(text: string): string {
  return text.trim().toLowerCase().replaceAll("ё", "е").replaceAll(/\s+/gu, " ");
}

function sameCells(a: ReadonlyArray<number>, b: ReadonlyArray<number>): boolean {
  const left = [...new Set(a)].toSorted((x, y) => x - y);
  const right = [...new Set(b)].toSorted((x, y) => x - y);
  return left.length === right.length && left.every((cell, index) => cell === right[index]);
}

/**
 * Tells whether the player did the task right.
 *
 * @param task - The task.
 * @param input - What the player did.
 * @returns True when the answer is right.
 */
export function checkTask(task: Readonly<Task>, input: Readonly<TaskInput>): boolean {
  if (task.kind === "choice" && input.kind === "choice") {
    const inRange = input.picked >= 0 && input.picked < task.options.length;
    return inRange && (task.correct === null || task.correct === input.picked);
  }
  if (task.kind === "type" && input.kind === "type") {
    const typed = plain(input.text);
    return typed !== "" && task.answers.some((answer) => plain(answer) === typed);
  }
  if (task.kind === "cells" && input.kind === "cells") {
    return sameCells(task.target, input.on);
  }
  if (task.kind === "tiles" && input.kind === "tiles") {
    return plain(task.answer) === plain(input.word);
  }
  if (task.kind === "symbol" && input.kind === "symbol") {
    const [row, col] = task.target;
    return input.at[0] === row && input.at[1] === col && input.value === task.answer;
  }
  if (task.kind === "akari" && input.kind === "akari") {
    return isAkariSolved(task.grid, input.bulbs);
  }
  if (task.kind === "goal") {
    return input.kind === "goal";
  }
  if (task.kind === "islands" && input.kind === "islands") {
    const solution = islandChars(task.solution);
    const wallsRight = solution.every((char, cell) => (char === "#") === (input.marks[cell] === "black"));
    return wallsRight && (task.dots ?? []).every((cell) => input.marks[cell] === "dot");
  }
  if (task.kind === "stars" && input.kind === "stars") {
    return task.targets.every(
      (target) => markAt(input.marks, target.row, target.col) === target.mark,
    );
  }
  if (task.kind === "kakuro" && input.kind === "kakuro") {
    return (
      input.entered.length === task.targets.length &&
      task.targets.every((target, index) => target.d === input.entered[index])
    );
  }
  return false;
}

/**
 * Says the right answer of a task in words, for the moment the lesson gives it away.
 *
 * @param task - The task.
 * @returns The answer, or an empty string when the board shows it instead.
 */
export function answerText(task: Readonly<Task>): string {
  if (task.kind === "choice") {
    return task.correct === null ? "" : (task.options[task.correct] ?? "");
  }
  if (task.kind === "type") {
    return task.answers[0] ?? "";
  }
  return task.kind === "tiles" || task.kind === "symbol" ? task.answer : "";
}

/** The numbers on the edges of a board task. */
export interface CellClues {
  /** Marked cells in every column. */
  cols: ReadonlyArray<number>;
  /** Marked cells in every row. */
  rows: ReadonlyArray<number>;
}

/**
 * Counts the marked cells in every row and column of a board task: the numbers on its edges.
 *
 * @param task - The board task.
 * @returns Counts by column and by row.
 */
export function cellClues(task: Readonly<CellsTask>): CellClues {
  const cols = Array.from(
    { length: task.cols },
    (_, col) => task.target.filter((cell) => cell % task.cols === col).length,
  );
  const rows = Array.from(
    { length: task.rows },
    (_, row) => task.target.filter((cell) => Math.floor(cell / task.cols) === row).length,
  );
  return { cols, rows };
}

/**
 * The cells of a symbol task the player can fill: the target alone, or with `find` every empty cell of its row.
 *
 * @param task - The task.
 * @returns Row and column of each open cell.
 */
export function symbolOpen(task: Readonly<SymbolTask>): Array<readonly [number, number]> {
  const [row, col] = task.target;
  if (task.find !== true) {
    return [[row, col]];
  }
  const line = task.board[row] ?? "";
  return Array.from(line).flatMap((char, each) => (char === "." ? [[row, each] as const] : []));
}

/** Bulbs and dots of an Akari board, as cell keys `row,col`. */
export interface AkariMarks {
  bulbs: Array<string>;
  dots: Array<string>;
}

/**
 * The bulbs and dots of an Akari task's worked solution, as cell keys `row,col`.
 *
 * @param task - The task.
 * @returns Bulbs and dots.
 */
export function akariAnswer(task: Readonly<AkariTask>): AkariMarks {
  const keys = (mark: AkariMove["mark"]): Array<string> =>
    task.moves.flatMap((move) => (move.mark === mark ? [cellKey(move.row, move.col)] : []));
  return { bulbs: keys("bulb"), dots: keys("dot") };
}
