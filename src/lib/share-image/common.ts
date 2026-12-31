import { dateSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import { formatPlayTime } from "@/lib/game/timer";
import { LIVE_SITE } from "@/lib/hub/games";
import { pictureRank } from "@/lib/results/lead";
import type { PictureTier, Standing } from "@/lib/results/lead";

import type { ShareCard } from "./types";

/** Language of a picture: Russian everywhere but the English anagram. */
export type ShareLang = "ru" | "en";

/** Joins the small facts of a picture. */
export const NOTE_GLUE = " · ";

/**
 * The day line of a picture, built as GameShell builds the subtitle of the game page.
 *
 * @param anchor - Date of the game's day 0.
 * @param day - Day index.
 * @param lang - Language of the picture.
 * @returns Text such as «День 35 · 9 декабря 2026 г.».
 */
export function daySubtitle(anchor: Readonly<Anchor>, day: number, lang: ShareLang): string {
  const date = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateSince(anchor, day));
  return `${lang === "en" ? "Day" : "День"} ${String(day)} · ${date}`;
}

/**
 * The address printed at the bottom: the live site and the game's path, without scheme and final slash.
 *
 * @param path - Path of the game, such as `/krugozor/`.
 * @returns Text such as `imangulov.uk/krugozor`.
 */
export function shareLink(path: string): string {
  return `${LIVE_SITE.replace(/^https?:\/\//u, "")}${path}`.replace(/\/$/u, "");
}

/**
 * The time fact of a picture, or nothing when the timer did not see the day.
 *
 * @param elapsedMs - Play time in ms, 0 when unknown.
 * @param lang - Language of the picture.
 * @returns Text such as «время 4:07», or an empty string.
 */
export function timeNote(elapsedMs: number, lang: ShareLang): string {
  if (elapsedMs <= 0) {
    return "";
  }
  return `${lang === "en" ? "time" : "время"} ${formatPlayTime(elapsedMs)}`;
}

/**
 * Words under the cup of the day's leader.
 *
 * @param lang - Language of the picture.
 * @returns The words.
 */
export function leaderLabel(lang: ShareLang): string {
  return lang === "en" ? "Leader of the day" : "Лидер дня";
}

/**
 * Words of the standing mark of a picture.
 *
 * @param tier - Which words.
 * @param lang - Language of the picture.
 * @returns Text such as «топ-3», «топ-10%» or «Отличная работа!».
 */
export function rankLabel(tier: Readonly<PictureTier>, lang: ShareLang): string {
  const en = lang === "en";
  if (tier.kind === "podium") {
    return en ? "top 3" : "топ-3";
  }
  if (tier.kind === "percent") {
    return en ? `top ${String(tier.percent)}%` : `топ-${String(tier.percent)}%`;
  }
  return en ? "Great job!" : "Отличная работа!";
}

/**
 * Joins the non-empty facts of a note.
 *
 * @param parts - Facts, some empty.
 * @returns The note.
 */
export function joinNote(parts: ReadonlyArray<string>): string {
  return parts.filter((part) => part !== "").join(NOTE_GLUE);
}

/**
 * Adds the standing mark of the player to a picture (see {@link pictureRank}: «топ-3», «топ-10/25/50%» or praise,
 * a crown for the top 10%, nothing for the leader, whose cup the card already carries).
 *
 * @param card - The picture.
 * @param standing - The player's standing in the table of the day.
 * @param lang - Language of the picture.
 * @returns The picture with the mark, or the same picture.
 */
export function withRank(card: ShareCard, standing: Readonly<Standing>, lang: ShareLang): ShareCard {
  const rank = pictureRank(standing);
  if (rank === null) {
    return card;
  }
  return {
    ...card,
    frame: { ...card.frame, rank: { crown: rank.crown, label: rankLabel(rank.tier, lang) } },
  };
}
