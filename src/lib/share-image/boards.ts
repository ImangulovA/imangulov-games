import { formatPlayTime } from "@/lib/game/timer";
import type { AkariDay } from "@/lib/games/akari";
import type { FleetDay } from "@/lib/games/battleships";
import type { TroixDay } from "@/lib/games/troix";
import { clueAt } from "@/lib/games/nurikabe";
import type { NurikabeDay } from "@/lib/games/nurikabe";
import type { StarDay } from "@/lib/games/star-battle";
import type { KakuroDay } from "@/lib/games/kakuro";
import type { TrackDay } from "@/lib/games/train-tracks";
import { hubGame, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";

import { daySubtitle, leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

function boardFrame(
  gameId: "train-tracks" | "battleships" | "troix" | "akari" | "nurikabe" | "star-battle" | "kakuro",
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
 * The result picture of a solved Troix day: the time and the empty grid; no symbols, neither given nor placed.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function troixCard(input: {
  day: Readonly<TroixDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "troix", mood: "good" },
    fileName: `troix-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "troix",
      { ...input, cols: day.size, rows: day.size },
      input.lang === "en" ? "Puzzle solved" : "Головоломка решена",
    ),
    hero: {
      colClues: [],
      cols: day.size,
      exits: [],
      fleet: [],
      fleetLabel: "",
      kind: "grid",
      rowClues: [],
      rows: day.size,
    },
  };
}

/**
 * The result picture of a solved Akari day: the time, the board size and the mascot; no bulbs, no numbers.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function akariCard(input: {
  day: Readonly<AkariDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "akari", mood: "good" },
    fileName: `akari-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "akari",
      { ...input, cols: day.cols, rows: day.rows },
      input.lang === "en" ? "Every cell is lit" : "Всё поле освещено",
    ),
    hero: {
      colClues: [],
      cols: day.cols,
      exits: [],
      fleet: [],
      fleetLabel: "",
      kind: "akari",
      rowClues: [],
      rows: day.rows,
    },
  };
}

/**
 * The result picture of a solved Nurikabe day: the time and the empty grid with its numbers; no black cells.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function islandsCard(input: {
  day: Readonly<NurikabeDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  const numbers: Array<readonly [number, number, number]> = [];
  for (let row = 0; row < day.rows; row += 1) {
    for (let col = 0; col < day.cols; col += 1) {
      const number = clueAt(day, row, col);
      if (number !== null) {
        numbers.push([row, col, number]);
      }
    }
  }
  return {
    mascot: { game: "nurikabe", mood: "good" },
    fileName: `nurikabe-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "nurikabe",
      { ...input, cols: day.cols, rows: day.rows },
      input.lang === "en" ? "The islands are found" : "Острова найдены",
    ),
    hero: {
      colClues: [],
      cols: day.cols,
      exits: [],
      fleet: [],
      fleetLabel: "",
      kind: "islands",
      numbers,
      rowClues: [],
      rows: day.rows,
    },
  };
}

/**
 * The result picture of a solved Star Battle day: the time and the empty board with the number of stars per row and
 * column; no star positions.
 *
 * @param input - What the end screen knows.
 * @param input.day - The puzzle.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.lang - Language of the picture; Russian when left out.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function starsCard(input: {
  day: Readonly<StarDay>;
  dayIndex: number;
  elapsedMs: number;
  lang?: Lang;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  const line = Array.from({ length: day.size }, () => day.stars);
  return {
    mascot: { game: "star-battle", mood: "good" },
    fileName: `star-battle-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "star-battle",
      { ...input, cols: day.size, rows: day.size },
      input.lang === "en" ? "All stars are in place" : "Все звёзды на местах",
    ),
    hero: {
      colClues: line,
      cols: day.size,
      exits: [],
      fleet: [],
      fleetLabel: "",
      kind: "stars",
      rowClues: line,
      rows: day.size,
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
