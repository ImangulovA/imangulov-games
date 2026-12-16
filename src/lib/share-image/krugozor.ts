import { HEARTS, orbParts, orbsOf, WIN_ORBS } from "@/lib/games/krugozor";
import type { KrugozorDay, KrugozorState } from "@/lib/games/krugozor";
import { hubGame } from "@/lib/hub/games";

import { daySubtitle, leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

const ORBS_PER_QUIZ = 3;

/**
 * The result picture of a finished day of Кругозор: title, orbs and hearts left per quiz, no answers.
 *
 * @param input - The day, its state, its index and the table standing.
 * @param input.day - Quizzes of the day.
 * @param input.state - What the player did.
 * @param input.dayIndex - Day index.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function krugozorCard(input: {
  day: Readonly<KrugozorDay>;
  state: Readonly<KrugozorState>;
  dayIndex: number;
  leading: boolean;
}): ShareCard {
  const { day, state, dayIndex, leading } = input;
  const game = hubGame("krugozor");
  const rows = day.puzzles.flatMap((quiz, index) => {
    const quizState = state.quizzes[index];
    return quizState === undefined
      ? []
      : [
          {
            hearts: quizState.hearts,
            orbs: orbsOf(quiz, quizState),
            parts: orbParts(quiz, quizState),
            title: quiz.title,
          },
        ];
  });
  const total = rows.reduce((sum, row) => sum + row.orbs, 0);
  const won = total >= WIN_ORBS;
  return {
    mascot: { game: game.id, mood: won ? "good" : "bad" },
    fileName: `krugozor-${String(dayIndex)}.png`,
    frame: {
      caption: won ? "День взят" : "Орбов не хватило",
      headline: `${String(total)} из ${String(day.puzzles.length * ORBS_PER_QUIZ)}`,
      leaderLabel: leaderLabel("ru"),
      leading,
      link: shareLink(game.path),
      note: "",
      subtitle: daySubtitle(game.anchor, dayIndex, "ru"),
      title: game.name,
      tone: won ? "ok" : "text",
    },
    hero: {
      kind: "krugozor",
      maxHearts: HEARTS,
      rows: rows.map(({ hearts, parts, title }) => ({ hearts, parts, title })),
    },
  };
}
