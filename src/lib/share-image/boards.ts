import { formatPlayTime } from "@/lib/game/timer";
import type { FleetDay } from "@/lib/games/battleships";
import type { KakuroDay } from "@/lib/games/kakuro";
import type { TrackDay } from "@/lib/games/train-tracks";
import { hubGame, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";

import { daySubtitle, leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

function boardFrame(
  gameId: "train-tracks" | "battleships" | "kakuro",
  input: {
    dayIndex: number;
    elapsedMs: number;
    lang?: Lang;
    leading: boolean;
    rows: number;
    cols: number;
  },
  caption: string,
): ShareCard["frame"] {
  const lang = input.lang ?? "ru";
  const en = lang === "en";
  const game = localGame(hubGame(gameId), lang);
  let headline = en ? "Solved" : "Решено";
  if (input.elapsedMs > 0) {
    headline = formatPlayTime(input.elapsedMs);
  }
  return {
    caption,
    headline,
    leaderLabel: leaderLabel(lang),
    leading: input.leading,
    link: shareLink(game.path),
    note: `${en ? "board" : "поле"} ${String(input.rows)}×${String(input.cols)}`,
    subtitle: daySubtitle(game.anchor, input.dayIndex, lang),
    title: game.name,
    tone: "text",
  };
}

/**
 * The result picture of a solved Train Tracks day: the time and the empty board with its public clues and two
 * entrances; no rails, no given pieces.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function tracksCard(input: {
  day: Readonly<TrackDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "train-tracks", mood: "good" },
    fileName: `train-tracks-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "train-tracks",
      { ...input, cols: day.cols, rows: day.rows },
      input.lang === "en" ? "The line is built" : "Дорога построена",
    ),
    hero: {
      colClues: [...day.colClues],
      cols: day.cols,
      exits: day.exits.map(([row, col, side]) => [row, col, side] as const),
      fleet: [],
      fleetLabel: "",
      kind: "tracks",
      rowClues: [...day.rowClues],
      rows: day.rows,
    },
  };
}

/**
 * The result picture of a solved Battleships day: the time, the empty sea with its public clues and the fleet as
 * lengths; no ship positions, no given cells.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function fleetCard(input: {
  day: Readonly<FleetDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  const en = input.lang === "en";
  return {
    mascot: { game: "battleships", mood: "good" },
    fileName: `battleships-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "battleships",
      { ...input, cols: day.cols, rows: day.rows },
      en ? "Fleet found" : "Флот найден",
    ),
    hero: {
      colClues: [...day.colClues],
      cols: day.cols,
      exits: [],
      fleet: day.fleet.toSorted((left, right) => right - left),
      fleetLabel: en ? "Fleet" : "Флот",
      kind: "fleet",
      rowClues: [...day.rowClues],
      rows: day.rows,
    },
  };
}

/**
 * The result picture of a solved Kakuro day: the time, the grid size and the mascot; no sums, no digits.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function kakuroCard(input: {
  day: Readonly<Pick<KakuroDay, "cols" | "rows">>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "kakuro", mood: "good" },
    fileName: `kakuro-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "kakuro",
      { ...input, cols: day.cols, rows: day.rows },
      input.lang === "en" ? "All sums match" : "Все суммы сходятся",
    ),
    hero: {
      colClues: [],
      cols: day.cols,
      exits: [],
      fleet: [],
      fleetLabel: "",
      kind: "kakuro",
      rowClues: [],
      rows: day.rows,
    },
  };
}
