import { z } from "zod";

import { isStarted } from "@/lib/game/player";
import type { Player } from "@/lib/game/player";
import { playedDaysOf } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";

import type { HubGame } from "./games";

/**
 * «Мои игры» on the hub: a returning player can keep only the games they play. A game joins the list by itself once
 * the player has opened at least `SHORTLIST_MIN_DAYS` of its days; the checklist adds or removes games on top of that.
 * Games marked new (`isNew`) are in the list by default, so that players try them; the checklist can untick them.
 */

/** Days of a game the player must have opened before the game joins «Мои игры» by itself. */
export const SHORTLIST_MIN_DAYS = 3;

const KEY = "ig-hub-shortlist";

const prefsSchema = z.object({
  /** Games the player ticked in the checklist although they have not played them enough. */
  added: z.array(z.string()),
  /** Whether the hub shows only «Мои игры». */
  on: z.boolean(),
  /** Games the player unticked although they have played them enough. */
  removed: z.array(z.string()),
});

export type ShortlistPrefs = z.infer<typeof prefsSchema>;

export function emptyShortlistPrefs(): ShortlistPrefs {
  return { added: [], on: false, removed: [] };
}

/**
 * Reads the «Мои игры» settings of this browser.
 *
 * @returns The saved settings, or the empty ones.
 */
export function loadShortlistPrefs(): ShortlistPrefs {
  try {
    const parsed = prefsSchema.safeParse(JSON.parse(window.localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : emptyShortlistPrefs();
  } catch {
    return emptyShortlistPrefs();
  }
}

export function saveShortlistPrefs(prefs: Readonly<ShortlistPrefs>): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Private mode or full storage: the choice lasts until the page closes.
  }
}

/**
 * Counts the days of a hub game the player has opened, as the game card does: Которыб from the player, the rest from
 * the saved progress.
 *
 * @param game - Hub game.
 * @param player - The player (Которыб days).
 * @param progress - Saved progress of the other games.
 * @returns Number of days with any play.
 */
export function playedDaysOfGame(
  game: Readonly<HubGame>,
  player: Readonly<Player>,
  progress: Readonly<Progress>,
): number {
  return game.local
    ? Object.values(player.days).filter((record) => isStarted(record)).length
    : playedDaysOf(progress, game.id);
}

/**
 * The games played often enough to join «Мои игры» by themselves.
 *
 * @param games - Hub games, in hub order.
 * @param played - Days played per game.
 * @returns Their ids, in hub order.
 */
export function playedEnough(
  games: ReadonlyArray<HubGame>,
  played: (game: HubGame) => number,
): Array<string> {
  return games.flatMap((game) => (played(game) >= SHORTLIST_MIN_DAYS ? [game.id] : []));
}

/**
 * «Мои игры»: the player's own games and the games marked new, minus the unticked ones.
 *
 * @param games - Hub games, in hub order.
 * @param auto - Ids of the games played enough (`playedEnough`).
 * @param prefs - The checklist changes.
 * @returns Ids of «Мои игры», in hub order.
 */
export function shortlistOf(
  games: ReadonlyArray<HubGame>,
  auto: ReadonlyArray<string>,
  prefs: Readonly<ShortlistPrefs>,
): Array<string> {
  return games.flatMap((game) =>
    (game.isNew || auto.includes(game.id) || prefs.added.includes(game.id)) &&
    !prefs.removed.includes(game.id)
      ? [game.id]
      : [],
  );
}

/**
 * Stores a checklist as the changes against the games played enough, so a game played enough later still joins by
 * itself unless the player unticked it. New games count as ticked by default.
 *
 * @param prefs - Current settings.
 * @param games - Games of the checklist (the other language's games keep their changes).
 * @param auto - Ids of the games played enough.
 * @param picked - Ids ticked in the checklist.
 * @returns The new settings.
 */
export function withPicked(
  prefs: Readonly<ShortlistPrefs>,
  games: ReadonlyArray<HubGame>,
  auto: ReadonlyArray<string>,
  picked: ReadonlyArray<string>,
): ShortlistPrefs {
  const shown = new Set(games.map((game) => game.id));
  const byDefault = (game: HubGame): boolean => game.isNew || auto.includes(game.id);
  const added = games.flatMap((game) =>
    picked.includes(game.id) && !byDefault(game) ? [game.id] : [],
  );
  const removed = games.flatMap((game) =>
    !picked.includes(game.id) && byDefault(game) ? [game.id] : [],
  );
  return {
    added: [...prefs.added.filter((id) => !shown.has(id)), ...added],
    on: prefs.on,
    removed: [...prefs.removed.filter((id) => !shown.has(id)), ...removed],
  };
}

/**
 * The heart on a game card: puts one game into «Мои игры» or takes it out, keeping the rest of the list as it is.
 *
 * @param prefs - Current settings.
 * @param games - Games of the hub page (the other language's games keep their changes).
 * @param auto - Ids of the games played enough.
 * @param id - The game whose heart was pressed.
 * @returns The new settings.
 */
export function withToggled(
  prefs: Readonly<ShortlistPrefs>,
  games: ReadonlyArray<HubGame>,
  auto: ReadonlyArray<string>,
  id: string,
): ShortlistPrefs {
  const mine = shortlistOf(games, auto, prefs);
  const picked = mine.includes(id) ? mine.filter((each) => each !== id) : [...mine, id];
  return withPicked(prefs, games, auto, picked);
}
