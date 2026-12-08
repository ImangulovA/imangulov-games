import { z } from "zod";

const sideSchema = z.enum(["N", "E", "S", "W"]);
/** A compass side of a cell. */
export type Side = z.infer<typeof sideSchema>;

const pieceSchema = z.tuple([z.number(), z.number(), z.string()]);

/** One day of Train Tracks, as in the original project. */
export const trackDaySchema = z.object({
  colClues: z.array(z.number()),
  cols: z.number(),
  exits: z.array(z.tuple([z.number(), z.number(), sideSchema])),
  givens: z.array(pieceSchema),
  rowClues: z.array(z.number()),
  rows: z.number(),
  solution: z.array(pieceSchema),
  tier: z.string(),
});
export type TrackDay = z.infer<typeof trackDaySchema>;

/** What the player drew: rails between neighbouring cells and cells marked empty. */
export const trackStateSchema = z.object({
  blocked: z.array(z.string()),
  done: z.boolean(),
  edges: z.array(z.string()),
});
export type TrackState = z.infer<typeof trackStateSchema>;

/** The rails of one cell. */
export interface CellRails {
  /** Sides with a rail, border stubs included. */
  sides: Array<Side>;
  /** Which of them are entrance stubs on the border. */
  stubs: Array<Side>;
}

/** How many cells are filled in every row and column. */
export interface LineCounts {
  /** Per row. */
  rows: Array<number>;
  /** Per column. */
  cols: Array<number>;
}

/** Sides in the order the original draws them. */
export const SIDES: ReadonlyArray<Side> = ["N", "E", "S", "W"];
const STEP: Record<Side, readonly [number, number]> = {
  E: [0, 1],
  N: [-1, 0],
  S: [1, 0],
  W: [0, -1],
};

/**
 * Names a cell.
 *
 * @param row - Row.
 * @param col - Column.
 * @returns Key such as `2,3`.
 */
export function cellKey(row: number, col: number): string {
  return `${String(row)},${String(col)}`;
}

/**
 * Finds the neighbour of a cell on a side.
 *
 * @param row - Row.
 * @param col - Column.
 * @param side - Side.
 * @returns Row and column of the neighbour (possibly outside the grid).
 */
export function neighbour(row: number, col: number, side: Side): [number, number] {
  const [dr, dc] = STEP[side];
  return [row + dr, col + dc];
}

/**
 * Names the edge between a cell and its neighbour on a side; both cells give the same name.
 *
 * @param row - Row.
 * @param col - Column.
 * @param side - Side.
 * @returns Edge key.
 */
export function edgeKey(row: number, col: number, side: Side): string {
  if (side === "E") {
    return `H,${cellKey(row, col)}`;
  }
  if (side === "W") {
    return `H,${cellKey(row, col - 1)}`;
  }
  return side === "S" ? `V,${cellKey(row, col)}` : `V,${cellKey(row - 1, col)}`;
}

function inside(day: Readonly<TrackDay>, row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < day.rows && col < day.cols;
}

function edgesOf(day: Readonly<TrackDay>, pieces: TrackDay["givens"]): Set<string> {
  const edges = new Set<string>();
  for (const [row, col, dirs] of pieces) {
    for (const side of SIDES) {
      const [nextRow, nextCol] = neighbour(row, col, side);
      if (dirs.includes(side) && inside(day, nextRow, nextCol)) {
        edges.add(edgeKey(row, col, side));
      }
    }
  }
  return edges;
}

/**
 * Lists the rails the puzzle gives away; they cannot be erased.
 *
 * @param day - The day.
 * @returns Edge keys.
 */
export function lockedEdges(day: Readonly<TrackDay>): Set<string> {
  return edgesOf(day, day.givens);
}

/**
 * Creates the state of an untouched day: only the given rails.
 *
 * @param day - The day.
 * @returns Fresh state.
 */
export function newTrackState(day: Readonly<TrackDay>): TrackState {
  return { blocked: [], done: false, edges: [...lockedEdges(day)] };
}

/**
 * Lists the sides a cell has rails on, counting the entrance stubs on the border.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @param row - Row.
 * @param col - Column.
 * @returns Sides with a rail and, separately, which of them are border stubs.
 */
export function cellSides(
  day: Readonly<TrackDay>,
  edges: ReadonlySet<string>,
  row: number,
  col: number,
): CellRails {
  const sides = SIDES.filter((side) => {
    const [nextRow, nextCol] = neighbour(row, col, side);
    return inside(day, nextRow, nextCol) && edges.has(edgeKey(row, col, side));
  });
  const stubs = day.exits
    .filter(([exitRow, exitCol]) => exitRow === row && exitCol === col)
    .map(([, , side]) => side);
  return { sides: [...sides, ...stubs], stubs };
}

/**
 * Counts the cells with track in every row and column.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @returns Counts per row and per column.
 */
export function trackCounts(day: Readonly<TrackDay>, edges: ReadonlySet<string>): LineCounts {
  const rows = Array.from({ length: day.rows }, () => 0);
  const cols = Array.from({ length: day.cols }, () => 0);
  for (let row = 0; row < day.rows; row += 1) {
    for (let col = 0; col < day.cols; col += 1) {
      if (cellSides(day, edges, row, col).sides.length > 0) {
        rows[row] = (rows[row] ?? 0) + 1;
        cols[col] = (cols[col] ?? 0) + 1;
      }
    }
  }
  return { cols, rows };
}

/**
 * Lists the cells shown as empty automatically: no rails, in a row or column that already has all its track.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @returns Keys of the cells to cross out.
 */
export function autoEmptyCells(day: Readonly<TrackDay>, edges: ReadonlySet<string>): Set<string> {
  const counts = trackCounts(day, edges);
  const crossed = new Set<string>();
  for (let row = 0; row < day.rows; row += 1) {
    for (let col = 0; col < day.cols; col += 1) {
      const full = counts.rows[row] === day.rowClues[row] || counts.cols[col] === day.colClues[col];
      if (full && cellSides(day, edges, row, col).sides.length === 0) {
        crossed.add(cellKey(row, col));
      }
    }
  }
  return crossed;
}

/**
 * Tells whether the drawn rails are exactly the solution.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @returns True when solved.
 */
export function isTrackSolved(day: Readonly<TrackDay>, edges: ReadonlySet<string>): boolean {
  const solution = edgesOf(day, day.solution);
  return edges.size === solution.size && [...edges].every((edge) => solution.has(edge));
}

function touchesFixed(day: Readonly<TrackDay>, row: number, col: number): boolean {
  const locked = lockedEdges(day);
  return (
    day.exits.some(([exitRow, exitCol]) => exitRow === row && exitCol === col) ||
    SIDES.some((side) => locked.has(edgeKey(row, col, side)))
  );
}

function finish(
  day: Readonly<TrackDay>,
  edges: ReadonlySet<string>,
  blocked: ReadonlyArray<string>,
): TrackState {
  return { blocked: [...blocked], done: isTrackSolved(day, edges), edges: [...edges] };
}

/**
 * Lays or erases the rail between two neighbouring cells; given rails stay.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param from - Row, column and the side the rail leaves through.
 * @param add - Whether to lay (true) or erase (false).
 * @returns New state.
 */
export function setRail(
  state: Readonly<TrackState>,
  day: Readonly<TrackDay>,
  from: readonly [number, number, Side],
  add: boolean,
): TrackState {
  const [row, col, side] = from;
  const [nextRow, nextCol] = neighbour(row, col, side);
  const key = edgeKey(row, col, side);
  if (!inside(day, nextRow, nextCol) || lockedEdges(day).has(key)) {
    return state;
  }
  const edges = new Set(state.edges);
  if (!add) {
    edges.delete(key);
    return finish(day, edges, state.blocked);
  }
  edges.add(key);
  const ends = new Set([cellKey(row, col), cellKey(nextRow, nextCol)]);
  return finish(
    day,
    edges,
    state.blocked.filter((cell) => !ends.has(cell)),
  );
}

/**
 * Marks a cell as empty (erasing the player's rails through it) or removes the mark.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param cell - Row and column.
 * @param add - Whether to mark (true) or unmark (false).
 * @returns New state.
 */
export function setEmptyMark(
  state: Readonly<TrackState>,
  day: Readonly<TrackDay>,
  cell: readonly [number, number],
  add: boolean,
): TrackState {
  const [row, col] = cell;
  const key = cellKey(row, col);
  if (touchesFixed(day, row, col)) {
    return state;
  }
  if (!add) {
    return { ...state, blocked: state.blocked.filter((marked) => marked !== key) };
  }
  const around = new Set(SIDES.map((side) => edgeKey(row, col, side)));
  const edges = new Set(state.edges.filter((edge) => !around.has(edge)));
  return finish(day, edges, state.blocked.includes(key) ? state.blocked : [...state.blocked, key]);
}

function railDegree(
  day: Readonly<TrackDay>,
  edges: ReadonlySet<string>,
  cell: readonly [number, number],
): number {
  return cellSides(day, edges, cell[0], cell[1]).sides.length;
}

/**
 * Finds the side a drawn rail leaves a cell through, other than back to the cell it came from.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @param cell - Row and column.
 * @param previous - Key of the cell the walk came from.
 * @returns The side, or undefined at the end of the track.
 */
function nextSide(
  day: Readonly<TrackDay>,
  edges: ReadonlySet<string>,
  cell: readonly [number, number],
  previous: string,
): Side | undefined {
  const [row, col] = cell;
  return SIDES.find((side) => {
    const [nextRow, nextCol] = neighbour(row, col, side);
    return (
      inside(day, nextRow, nextCol) &&
      edges.has(edgeKey(row, col, side)) &&
      cellKey(nextRow, nextCol) !== previous
    );
  });
}

/**
 * Follows the drawn rails from a cell until the track stops.
 *
 * @param day - The day.
 * @param edges - Rails drawn.
 * @param start - Row and column to start from.
 * @returns Key of the last cell.
 */
function trackEnd(
  day: Readonly<TrackDay>,
  edges: ReadonlySet<string>,
  start: readonly [number, number],
): string {
  let previous = "";
  let current = start;
  for (let step = 0; step < day.rows * day.cols; step += 1) {
    const side = nextSide(day, edges, current, previous);
    if (side === undefined) {
      break;
    }
    previous = cellKey(current[0], current[1]);
    current = neighbour(current[0], current[1], side);
  }
  return cellKey(current[0], current[1]);
}

/**
 * Reads a tap on a cell as one move: the cell joins the open track ends next to it. An empty cell
 * next to one open end extends the track; an empty cell between two open ends bridges them; an
 * open end next to another open end joins them. Anything else (no open end around, more ends than
 * the cell has room for, a cell marked empty, or a join that would close a loop) is ambiguous.
 *
 * @param state - Current state.
 * @param day - The day.
 * @param cell - Row and column of the tapped cell.
 * @returns New state, or null when the tap is ambiguous.
 */
export function tapRail(
  state: Readonly<TrackState>,
  day: Readonly<TrackDay>,
  cell: readonly [number, number],
): TrackState | null {
  const [row, col] = cell;
  const edges = new Set(state.edges);
  const degree = railDegree(day, edges, cell);
  if (state.blocked.includes(cellKey(row, col)) || degree >= 2) {
    return null;
  }
  const ends = SIDES.filter((side) => {
    const next = neighbour(row, col, side);
    return (
      inside(day, next[0], next[1]) &&
      !edges.has(edgeKey(row, col, side)) &&
      railDegree(day, edges, next) === 1
    );
  });
  if (ends.length === 0 || ends.length > 2 - degree) {
    return null;
  }
  const joined = ends.map((side) => neighbour(row, col, side));
  const [first, second] = joined;
  const loop =
    first !== undefined &&
    (degree === 1
      ? trackEnd(day, edges, cell) === cellKey(first[0], first[1])
      : second !== undefined && trackEnd(day, edges, first) === cellKey(second[0], second[1]));
  if (loop) {
    return null;
  }
  let next: TrackState = state;
  for (const side of ends) {
    next = setRail(next, day, [row, col, side], true);
  }
  return next.edges.length === state.edges.length ? null : next;
}
