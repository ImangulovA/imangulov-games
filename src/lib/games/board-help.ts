import { z } from "zod";

/**
 * Hints of the logic boards (akari, kakuro, nurikabe, star-battle, troix), owner's rule of 2026-12-28: a check that
 * shows the wrong cells costs 1 minute, a cell the player picks and gets opened costs 3 minutes. The cost is added
 * to the play time; the table ranks by that total («Итог»).
 */
export const CHECK_PENALTY_S = 60;
/** Price of one opened cell, in seconds. */
export const OPEN_PENALTY_S = 180;
/** The share text's mark of a board solved without any hint (owner, 2026-12-28, asked for something like a crown of thorns). */
export const NO_HINTS_EMOJI = "🌵";

const SECOND = 1000;

/** Hints taken on a day: checks made and the cells opened (keys `row,col`). */
export const boardHelpSchema = z.object({
  checks: z.number().int().nonnegative(),
  opened: z.array(z.string()),
});
export type BoardHelp = z.infer<typeof boardHelpSchema>;

/** No hints taken. */
export const NO_HELP: BoardHelp = { checks: 0, opened: [] };

/** A board state that may carry hints (states saved before hints have none). */
export interface HelpState {
  done: boolean;
  help?: BoardHelp | undefined;
}

/**
 * The hints of a state.
 *
 * @param state - The board state.
 * @returns Its hints, none when it carries none.
 */
export function helpOf(state: Readonly<HelpState>): BoardHelp {
  return state.help ?? NO_HELP;
}

/**
 * Whether any hint was taken.
 *
 * @param help - The hints.
 * @returns True after a check or an opened cell.
 */
export function tookHints(help: Readonly<BoardHelp>): boolean {
  return help.checks > 0 || help.opened.length > 0;
}

/**
 * The time the hints cost: 60 s a check plus 180 s an opened cell.
 *
 * @param checks - Checks made.
 * @param opens - Cells opened.
 * @returns Seconds.
 */
export function penaltySeconds(checks: number, opens: number): number {
  return CHECK_PENALTY_S * checks + OPEN_PENALTY_S * opens;
}

/**
 * The time the hints of a day cost.
 *
 * @param help - The hints.
 * @returns Milliseconds.
 */
export function helpPenaltyMs(help: Readonly<BoardHelp>): number {
  return penaltySeconds(help.checks, help.opened.length) * SECOND;
}

/** What a game tells the hints about its board. */
export interface HelpRules<State extends HelpState> {
  /** The player's mark in a cell, as a string to compare; "" for an empty cell. */
  mark: (state: Readonly<State>, key: string) => string;
  /** Cells whose mark is not the answer's; empty cells are not mistakes. */
  wrong: (state: Readonly<State>) => Array<string>;
  /**
   * The state with one cell set to its answer (its done flag updated), or null where the cell takes no mark: a given,
   * a clue, a black cell.
   */
  open: (state: Readonly<State>, key: string) => State | null;
}

/**
 * Gives a new board the hints taken so far and puts every opened cell back to its answer, so a tap, a drag, an undo
 * or a reset never changes an opened cell.
 *
 * @param rules - The game's rules.
 * @param help - The hints to keep.
 * @param state - The new board.
 * @returns The board with the hints.
 */
export function keepHelp<State extends HelpState>(
  rules: Readonly<HelpRules<State>>,
  help: Readonly<BoardHelp>,
  state: State,
): State {
  let next = state;
  for (const key of help.opened) {
    next = rules.open(next, key) ?? next;
  }
  // A state never carries hints with no hint in them (`withCheck` and `withOpened` only add), so there is no field
  // to drop here.
  if (!tookHints(help)) {
    return next;
  }
  return { ...next, help: { checks: help.checks, opened: [...help.opened] } };
}

/**
 * Whether two states show the same board and the same hints (the saved state is parsed anew on every render, so
 * objects are compared by content).
 *
 * @param one - A state.
 * @param other - Another state.
 * @returns True when equal.
 */
export function sameState(one: Readonly<HelpState>, other: Readonly<HelpState>): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

/**
 * Adds a check to the hints.
 *
 * @param help - The hints so far.
 * @returns The hints with one more check.
 */
export function withCheck(help: Readonly<BoardHelp>): BoardHelp {
  return { checks: help.checks + 1, opened: [...help.opened] };
}

/**
 * Adds an opened cell to the hints.
 *
 * @param help - The hints so far.
 * @param key - The cell.
 * @returns The hints with the cell, unchanged when it is open already.
 */
export function withOpened(help: Readonly<BoardHelp>, key: string): BoardHelp {
  return help.opened.includes(key) ? help : { checks: help.checks, opened: [...help.opened, key] };
}

/**
 * Hint fields of a solved day's result blob: `checks` and `opens`, left out when no hint was taken.
 *
 * @param help - The hints.
 * @returns The fields.
 */
export function helpResult(help: Readonly<BoardHelp>): { checks?: number; opens?: number } {
  return tookHints(help) ? { checks: help.checks, opens: help.opened.length } : {};
}
