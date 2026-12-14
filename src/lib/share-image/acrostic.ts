import { parseFact } from "@/lib/games/acrostic";
import type { AcrosticDay, AcrosticState } from "@/lib/games/acrostic";
import { formatPlayTime } from "@/lib/game/timer";
import { hubGame } from "@/lib/hub/games";

import { daySubtitle, leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

// Marks the game shows from the start; letters and digits outside the puzzle alphabet stay hidden.
const PUNCTUATION = /^[\p{P}\p{S}]$/u;

/**
 * The result picture of a finished Акросстих: the fact as empty cells (its shape, never its letters), one dot per
 * clue and the time.
 *
 * @param input - What the result screen knows.
 * @param input.day - The puzzle.
 * @param input.state - What the player did.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function acrosticCard(input: {
  day: Readonly<AcrosticDay>;
  state: Readonly<AcrosticState>;
  dayIndex: number;
  elapsedMs: number;
  leading: boolean;
}): ShareCard {
  const { day, state, dayIndex, elapsedMs, leading } = input;
  const game = hubGame("akrosstih");
  const words = parseFact(day.fact).map((word) =>
    word.map((token) => {
      if (token.kind === "cell") {
        return null;
      }
      return PUNCTUATION.test(token.glyph) ? token.glyph : "·";
    }),
  );
  const marks = day.clues.map((clue, index) => {
    const how = state.how[index] ?? "";
    if (how === "gave") {
      return "given" as const;
    }
    const hinted = how === "help" || clue.cells.some((cell) => state.hinted.includes(cell));
    return how === "text" || hinted ? ("opened" as const) : ("typed" as const);
  });
  const letters = day.clues.reduce((sum, clue) => sum + clue.cells.length, 0);
  let headline = elapsedMs > 0 ? formatPlayTime(elapsedMs) : "Решён";
  let caption = elapsedMs > 0 ? "Акросстих решён" : "";
  if (state.gaveUp) {
    headline = `${String(state.knownBeforeGiveUp ?? 0)} из ${String(letters)}`;
    caption = "букв найдено до сдачи";
  }
  return {
    mascot: { game: game.id, mood: state.gaveUp ? "bad" : "good" },
    fileName: `acrosstikh-${String(dayIndex)}.png`,
    frame: {
      caption,
      headline,
      leaderLabel: leaderLabel("ru"),
      leading,
      link: shareLink(game.path),
      note: state.hinted.length > 0 ? `Подсказок: ${String(state.hinted.length)}` : "",
      subtitle: daySubtitle(game.anchor, dayIndex, "ru"),
      title: game.name,
      tone: state.gaveUp ? "bad" : "text",
    },
    hero: {
      gaveUp: state.gaveUp,
      kind: "acrostic",
      legend: ["набран", "открыт", "сдан"],
      marks,
      words,
    },
  };
}
