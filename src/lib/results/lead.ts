import type { Place } from "./client";

/** The cup a share text carries when the player tops the table of the day. */
export const LEAD_CUP = "🏆";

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
 * The cup to put at the end of the result line of a share text.
 *
 * @param leading - Whether the player tops the table of the day.
 * @returns ` 🏆`, or "" when the player does not lead.
 */
export function leadCup(leading: boolean): string {
  return leading ? ` ${LEAD_CUP}` : "";
}

/**
 * The end-screen words for the player's place in the table of the day.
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
  return english
    ? `You placed ${ordinal(place.place)} of ${String(place.players)}`
    : `Вы — ${String(place.place)}-й из ${String(place.players)}`;
}
