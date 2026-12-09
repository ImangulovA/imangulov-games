import { formatPlayTime } from "@/lib/game/timer";
import type { FleetDay } from "@/lib/games/battleships";
import type { TrackDay } from "@/lib/games/train-tracks";
import { hubGame } from "@/lib/hub/games";

import { daySubtitle, leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

function boardFrame(
  gameId: "train-tracks" | "battleships",
  input: { dayIndex: number; elapsedMs: number; leading: boolean; rows: number; cols: number },
  caption: string,
): ShareCard["frame"] {
  const game = hubGame(gameId);
  return {
    caption,
    headline: input.elapsedMs > 0 ? formatPlayTime(input.elapsedMs) : "Решено",
    leaderLabel: leaderLabel("ru"),
    leading: input.leading,
    link: shareLink(game.path),
    note: `поле ${String(input.rows)}×${String(input.cols)}`,
    subtitle: daySubtitle(game.anchor, input.dayIndex, "ru"),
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
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function tracksCard(input: {
  day: Readonly<TrackDay>;
  dayIndex: number;
  elapsedMs: number;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "train-tracks", mood: "good" },
    fileName: `train-tracks-${String(input.dayIndex)}.png`,
    frame: boardFrame(
      "train-tracks",
      { ...input, cols: day.cols, rows: day.rows },
      "Дорога построена",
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
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function fleetCard(input: {
  day: Readonly<FleetDay>;
  dayIndex: number;
  elapsedMs: number;
  leading: boolean;
}): ShareCard {
  const { day } = input;
  return {
    mascot: { game: "battleships", mood: "good" },
    fileName: `battleships-${String(input.dayIndex)}.png`,
    frame: boardFrame("battleships", { ...input, cols: day.cols, rows: day.rows }, "Флот найден"),
    hero: {
      colClues: [...day.colClues],
      cols: day.cols,
      exits: [],
      fleet: day.fleet.toSorted((left, right) => right - left),
      fleetLabel: "Флот",
      kind: "fleet",
      rowClues: [...day.rowClues],
      rows: day.rows,
    },
  };
}
