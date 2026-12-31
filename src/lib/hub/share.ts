import { dayIndexSince } from "@/lib/game/calendar";
import { formatPoints, isFinished, pointsOf, recordOf } from "@/lib/game/player";
import type { Player } from "@/lib/game/player";
import { entryOf } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";

import { EN_GAMES } from "@/lib/lang";
import type { Lang } from "@/lib/lang";

import { HUB_GAMES, LIVE_SITE, localGame } from "./games";

const GAME_EMOJI = new Map([
  ["krillioner", "💰"],
  ["krillioner-it", "💻"],
  ["krugozor", "🔮"],
  ["kuda-letim", "✈️"],
  ["akrosstih", "✍️"],
  ["train-tracks", "🚂"],
  ["battleships", "🚢"],
  ["troix", "❌"],
  ["akari", "💡"],
  ["nurikabe", "🏝️"],
  ["star-battle", "⭐"],
  ["kakuro", "🔢"],
  ["kotoryb", "🐱🐠"],
  ["anagramma", "🔤"],
  ["anagram-daily", "🔤"],
]);

/**
 * Results of completed editions for today's calendar date, without unfinished or archive days.
 * @param player - Saved Которыб results.
 * @param progress - Saved results of other games.
 * @param now - Current timestamp.
 * @param lang - Hub language: the English hub counts only its English games, under their English names.
 * @returns One recorded result per completed edition today.
 */
export function completedToday(
  player: Readonly<Player>,
  progress: Readonly<Progress>,
  now: number,
  lang: Lang = "ru",
): Array<string> {
  const lines: Array<string> = [];
  const games = lang === "en" ? HUB_GAMES.filter((game) => EN_GAMES.has(game.id)) : HUB_GAMES;
  for (const game of games.map((item) => localGame(item, lang))) {
    const day = dayIndexSince(game.anchor, now);
    if (game.local) {
      const record = recordOf(player, day);
      if (record !== null && isFinished(record)) {
        lines.push(
          `${GAME_EMOJI.get(game.id) ?? "🎮"} ${game.name} · ${formatPoints(pointsOf(record.results))}/${String(record.results.length)}`,
        );
      }
    } else {
      const entry = entryOf(progress, game.id, day);
      if (entry !== null && entry.finished) {
        lines.push(`${GAME_EMOJI.get(game.id) ?? "🎮"} ${game.name} · ${entry.summary}`);
      }
    }
  }
  return lines;
}

/**
 * Copies one homepage link and the actual recorded results of every completed game today.
 * @param results - Completed editions today.
 * @returns Text to copy, or empty text without completed games.
 */
export function hubShareText(results: ReadonlyArray<string>): string {
  return results.length === 0 ? "" : [LIVE_SITE, ...results].join("\n");
}
