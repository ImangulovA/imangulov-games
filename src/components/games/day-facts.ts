import { createContext, useContext } from "react";

/** What the shell knows about the shown day that a game's share text needs. */
export interface DayFacts {
  /** Play time of the day in ms; 0 when the timer did not see it. */
  elapsedMs: number;
  /** Whether the player tops the table of the day so far. */
  leading: boolean;
  /** Whether the player is in the top 10% of the table of the day (the share text gets a crown). */
  topTenth: boolean;
  /** The player's place as a whole percent of the table of the day, or null when unknown (the picture's «top N%»). */
  topPercent: number | null;
  /** The player's place in the table of the day, or null when unknown (the picture's «топ-3»). */
  place: number | null;
}

const NO_FACTS: DayFacts = { elapsedMs: 0, leading: false, place: null, topPercent: null, topTenth: false };

/** Set by GameShell around the game. */
export const DayFactsContext = createContext<DayFacts>(NO_FACTS);

/**
 * Time and table standing of the shown day, as GameShell provides them.
 *
 * @returns The facts; zero time and no lead outside a GameShell.
 */
export function useDayFacts(): DayFacts {
  return useContext(DayFactsContext);
}
