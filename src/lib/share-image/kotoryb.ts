import { formatPoints, pointsOf } from "@/lib/game/player";
import type { DayRecord } from "@/lib/game/player";
import { dayWinner, winnerLine } from "@/lib/game/share";
import { hubGame } from "@/lib/hub/games";

import { daySubtitle, leaderLabel, shareLink, timeNote } from "./common";
import type { ShareCard } from "./types";

/**
 * The result picture of a finished day of Которыб: score, verdict, time and one tile per article. Outlines of the
 * article pictures are added in the browser (`withOutlines`), never names or categories.
 *
 * @param input - What the end panel knows.
 * @param input.record - The finished day.
 * @param input.dayIndex - Day index.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function kotorybCard(input: {
  record: Readonly<DayRecord>;
  dayIndex: number;
  leading: boolean;
}): ShareCard {
  const { record, dayIndex, leading } = input;
  const game = hubGame("kotoryb");
  const winner = dayWinner(record.results);
  let tone: "ok" | "bad" | "text" = "text";
  if (winner !== "draw") {
    tone = winner === "cat" ? "ok" : "bad";
  }
  return {
    mascot: { game: game.id, mood: tone === "bad" ? "bad" : "good" },
    fileName: `kotoryb-${String(dayIndex)}.png`,
    frame: {
      caption: winnerLine(record.results),
      headline: `${formatPoints(pointsOf(record.results))} из ${String(record.results.length)}`,
      leaderLabel: leaderLabel("ru"),
      leading,
      // The hub still lists the old /ru-catfishing path (301 to /kotoryb); print the current one.
      link: shareLink("/kotoryb"),
      note: timeNote(record.elapsedMs ?? 0, "ru"),
      subtitle: daySubtitle(game.anchor, dayIndex, "ru"),
      title: game.name,
      tone,
    },
    hero: {
      kind: "kotoryb",
      outlines: record.results.map(() => null),
      tiles: [...record.results],
    },
  };
}
