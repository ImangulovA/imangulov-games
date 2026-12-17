import { formatPlayTime } from "@/lib/game/timer";
import { HUB_GAMES } from "@/lib/hub/games";
import { KOTORYB_LEGACY_ID } from "@/lib/legacy/kotoryb";
import type { Lang } from "@/lib/lang";
import { RESULTS_GAMES } from "@/lib/results/games";

import type { GameStats } from "./friends";

/**
 * Lines of the profile page: a player's averages per game (games-accounts `src/stats.js`), formatted, and the
 * «Сравнить со мной» pairing with the viewer's own.
 */

const PERCENT = 100;
const SECOND = 1000;

/** How a game's average score reads: caption and how the number prints. */
interface ScoreView {
  label: Record<Lang, string>;
  format: (score: number, lang: Lang) => string;
}

/**
 * Prints a number the Russian way: whole numbers as they are, others with one decimal and a comma.
 *
 * @param value - Number.
 * @param lang - Language of the interface: English keeps the decimal point.
 * @returns Text.
 */
export function formatAverage(value: number, lang: Lang = "ru"): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  const text = value.toFixed(1);
  return lang === "en" ? text : text.replace(".", ",");
}

const POINTS: Record<Lang, string> = { en: "Average points", ru: "Очки в среднем" };

/** Average score captions, by hub game id; a game missing here has no score (time only). */
const SCORE_VIEWS: ReadonlyMap<string, ScoreView> = new Map([
  ["krugozor", { format: formatAverage, label: { en: "Average orbs", ru: "Орбы в среднем" } }],
  // Stored as -flights: fewer is better.
  [
    "kuda-letim",
    {
      format: (score: number, lang: Lang) => formatAverage(-score, lang),
      label: { en: "Average flights", ru: "Перелёты в среднем" },
    },
  ],
  // Stored as -(seconds + hint penalties).
  [
    "akrosstih",
    {
      format: (score: number) => formatPlayTime(-score * SECOND),
      label: { en: "Average result", ru: "Итог в среднем" },
    },
  ],
  ["battleships", { format: formatAverage, label: POINTS }],
  ["kotoryb", { format: formatAverage, label: POINTS }],
  ["anagramma", { format: formatAverage, label: POINTS }],
  ["anagram-daily", { format: formatAverage, label: POINTS }],
]);

/** A game of the profile: the hub game and the results key the server uses. */
export interface ProfileGame {
  /** Hub game id (`src/lib/hub/games.ts`). */
  id: string;
  /** Name of the game. */
  name: string;
  /** Results table key (`GAME.id` of the original). */
  legacyId: string;
}

/** Games a profile can show, in the hub's order. */
export const PROFILE_GAMES: ReadonlyArray<ProfileGame> = HUB_GAMES.flatMap((game) => {
  const legacyId = game.id === "kotoryb" ? KOTORYB_LEGACY_ID : RESULTS_GAMES.get(game.id)?.legacyId;
  return legacyId === undefined ? [] : [{ id: game.id, legacyId, name: game.name }];
});

/** One line of a game's stats. */
export interface StatLine {
  label: string;
  value: string;
}

/**
 * The lines of one game's stats; lines the game has no data for are left out.
 *
 * @param game - Hub game id.
 * @param stats - The player's averages.
 * @param short - Print the solved share without the counts, for the narrow two-column comparison.
 * @param lang - Language of the interface.
 * @returns Caption and value per line.
 */
export function statLines(
  game: string,
  stats: Readonly<GameStats>,
  short = false,
  lang: Lang = "ru",
): Array<StatLine> {
  const en = lang === "en";
  const lines: Array<StatLine> = [{ label: en ? "Days played" : "Дней сыграно", value: String(stats.days) }];
  if (stats.days > 0) {
    const share = Math.round((stats.solved / stats.days) * PERCENT);
    lines.push({
      label: en ? "Solved" : "Решено",
      value: short
        ? `${String(share)}%`
        : `${String(share)}% (${String(stats.solved)} ${en ? "of" : "из"} ${String(stats.days)})`,
    });
  }
  if (stats.avgMs !== null) {
    lines.push({ label: en ? "Average time" : "Среднее время", value: formatPlayTime(stats.avgMs) });
  }
  if (stats.bestMs !== null) {
    lines.push({ label: en ? "Best time" : "Лучшее время", value: formatPlayTime(stats.bestMs) });
  }
  const view = SCORE_VIEWS.get(game);
  if (view !== undefined && stats.avgScore !== null) {
    lines.push({ label: view.label[lang], value: view.format(stats.avgScore, lang) });
  }
  return lines;
}

/** One row of the comparison: the same line for the player and the viewer. */
export interface CompareLine {
  label: string;
  theirs: string;
  mine: string;
}

/**
 * Lines of a game for both players; a line only one of them has shows «—» for the other.
 *
 * @param game - Hub game id.
 * @param theirs - The player's averages.
 * @param mine - The viewer's averages.
 * @param lang - Language of the interface.
 * @returns Caption and both values per line.
 */
export function compareLines(
  game: string,
  theirs: Readonly<GameStats>,
  mine: Readonly<GameStats>,
  lang: Lang = "ru",
): Array<CompareLine> {
  const a = statLines(game, theirs, true, lang);
  const b = statLines(game, mine, true, lang);
  const labels = [...new Set([...a, ...b].map((line) => line.label))];
  return labels.map((label) => ({
    label,
    mine: b.find((line) => line.label === label)?.value ?? "—",
    theirs: a.find((line) => line.label === label)?.value ?? "—",
  }));
}

/** A game on the profile with the player's stats and, when comparing, the viewer's. */
export interface ProfileGameStats {
  game: ProfileGame;
  theirs: GameStats;
  mine: GameStats | null;
}

/**
 * The games to show, in the hub's order: every game the player has played, or with `mine` only the games both
 * have played.
 *
 * @param theirs - The player's averages.
 * @param mine - The viewer's averages to compare with, or null.
 * @returns Games with stats.
 */
export function profileGames(
  theirs: ReadonlyArray<GameStats>,
  mine: ReadonlyArray<GameStats> | null,
): Array<ProfileGameStats> {
  const out: Array<ProfileGameStats> = [];
  for (const game of PROFILE_GAMES) {
    const their = theirs.find((each) => each.game === game.legacyId);
    if (their === undefined || their.days === 0) {
      continue;
    }
    if (mine === null) {
      out.push({ game, mine: null, theirs: their });
      continue;
    }
    const my = mine.find((each) => each.game === game.legacyId);
    if (my !== undefined && my.days > 0) {
      out.push({ game, mine: my, theirs: their });
    }
  }
  return out;
}
