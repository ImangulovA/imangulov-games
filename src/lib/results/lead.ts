import type { Place } from "./client";

/** The cup a share text carries when the player tops the table of the day. */
export const LEAD_CUP = "🏆";

/** The crown a share text carries when the player is in the top 10% of the table of the day but not first. */
export const TOP_CROWN = "👑";

/** Places up to this share of the table (10%) get the place and the crown. */
const TOP_TENTH = 0.1;

/** Places up to this share of the table (50%) get «top N%»; lower places get praise only. */
const TOP_HALF = 0.5;

const PERCENT = 100;

/**
 * Whether the player tops the table of the day so far (place 1; in tables that rank by time, the fastest).
 *
 * @param place - The player's place, or null when unknown.
 * @returns True on first place.
 */
export function isLeading(place: Readonly<Place> | null): boolean {
  return place?.place === 1;
}

/**
 * Whether the player's place is in the top 10% of the table of the day (place / players <= 0.1).
 *
 * @param place - The player's place, or null when unknown.
 * @returns True in the top 10%.
 */
export function isTopTenth(place: Readonly<Place> | null): boolean {
  return (
    place !== null &&
    place.place !== null &&
    place.players > 0 &&
    place.place / place.players <= TOP_TENTH
  );
}

/**
 * The player's place as a share of the table, rounded up: place 12 of 100 = top 12%.
 *
 * @param place - The player's place.
 * @param players - Players in the table.
 * @returns Whole percent, 1..100.
 */
export function topPercent(place: number, players: number): number {
  return Math.ceil((place * PERCENT) / players);
}

/**
 * The mark to put at the end of the result line of a share text.
 *
 * @param leading - Whether the player tops the table of the day.
 * @param topTenth - Whether the player is in the top 10% of the table of the day.
 * @returns ` 🏆` for the leader, ` 👑` for the rest of the top 10%, otherwise "".
 */
export function leadCup(leading: boolean, topTenth = false): string {
  if (leading) {
    return ` ${LEAD_CUP}`;
  }
  return topTenth ? ` ${TOP_CROWN}` : "";
}

/**
 * The end-screen words for the player's place in the table of the day. A long table makes a plain place look
 * sad, so only the top 10% see «N-й из M»; the top 50% see «топ N%»; the rest get praise. The caller adds the
 * link to the table after the words.
 *
 * @param place - The player's place; null place = a day given up.
 * @param english - Whether the game speaks English.
 * @param ordinal - English ordinal of a place, such as `2nd`.
 * @returns The line.
 */
export function placeLine(
  place: Readonly<Place>,
  english: boolean,
  ordinal: (place: number) => string,
): string {
  if (place.place === null) {
    return `${english ? "Players" : "Игроков"}: ${String(place.players)}`;
  }
  if (place.place === 1) {
    return english ? "You're in the lead so far" : "Пока вы лидируете";
  }
  if (place.place / place.players <= TOP_TENTH) {
    return english
      ? `You placed ${ordinal(place.place)} of ${String(place.players)}`
      : `Вы — ${String(place.place)}-й из ${String(place.players)}`;
  }
  if (place.place / place.players <= TOP_HALF) {
    const percent = String(topPercent(place.place, place.players));
    return english ? `You're in the top ${percent}%` : `Вы в топ-${percent}%`;
  }
  return english ? "Great job" : "Отличная работа";
}
