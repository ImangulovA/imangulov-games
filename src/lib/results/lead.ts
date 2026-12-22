import type { Place } from "./client";

/** The cup a share text carries when the player tops the table of the day. */
export const LEAD_CUP = "🏆";

/** The crown a share text carries when the player is in the top 10% of the table of the day but not first. */
export const TOP_CROWN = "👑";

/** Places up to this share of the table (10%) get the place and the crown. */
const TOP_TENTH = 0.1;

/** Places up to this share of the table (50%) get «top N%»; lower places get praise only. */
const TOP_HALF = 0.5;

/** A share picture shows «top N%» below this share of the table (25%; owner's rule, 2026-12-22). */
const PICTURE_TOP = 25;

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
 * The player's place as a whole percent of the table, or null when the place is unknown or the day was given up.
 *
 * @param place - The player's place, or null when unknown.
 * @returns Whole percent, 1..100, or null.
 */
export function placePercent(place: Readonly<Place> | null): number | null {
  if (place === null || place.place === null || place.players <= 0) {
    return null;
  }
  return topPercent(place.place, place.players);
}

/** The player's standing in the table of the day, as share texts and pictures use it. */
export interface Standing {
  /** Whether the player tops the table. */
  leading: boolean;
  /** Whether the player is in the top 10%. */
  topTenth: boolean;
  /** The place as a whole percent, or null when unknown. */
  topPercent: number | null;
}

/**
 * The standing of a place in the table of the day.
 *
 * @param place - The player's place, or null when unknown.
 * @returns Lead, top 10% and percent.
 */
export function standingOf(place: Readonly<Place> | null): Standing {
  return { leading: isLeading(place), topPercent: placePercent(place), topTenth: isTopTenth(place) };
}

/** What a share picture shows beside the game name for a player who is not the leader. */
export interface PictureRank {
  /** The player's place as a whole percent of the table. */
  percent: number;
  /** Whether a crown goes above the words (the top 10%, the same players whose share text gets 👑). */
  crown: boolean;
}

/**
 * The «top N%» mark of a share picture: none for the leader (the cup stands there), a crown with the words for the
 * top 10%, the words alone below 25%, nothing lower.
 *
 * @param standing - The player's standing in the table of the day.
 * @param standing.leading - Whether the player tops the table.
 * @param standing.topTenth - Whether the player is in the top 10%.
 * @param standing.topPercent - The place as a whole percent, or null when unknown.
 * @returns The mark, or null.
 */
export function pictureRank(standing: Readonly<Standing>): PictureRank | null {
  const { leading, topTenth, topPercent: percent } = standing;
  if (leading || percent === null) {
    return null;
  }
  if (topTenth) {
    return { crown: true, percent };
  }
  return percent < PICTURE_TOP ? { crown: false, percent } : null;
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
