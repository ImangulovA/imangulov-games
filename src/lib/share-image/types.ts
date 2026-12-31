import type { OrbPart } from "@/lib/games/krugozor";

/** Colour of the big result line. */
export type Tone = "ok" | "bad" | "text";

/** The parts every result picture shares: header, result lines and the link at the bottom. */
export interface ShareFrame {
  /** Name of the game. */
  title: string;
  /** Day number and date, as the game's header shows them. */
  subtitle: string;
  /** The big result: a score, a time or a short verdict. */
  headline: string;
  /** Colour of the headline. */
  tone: Tone;
  /** Line under the headline, or empty. */
  caption: string;
  /** Small facts under the caption (time, help), or empty. */
  note: string;
  /** Address of the game without the scheme, such as `imangulov.uk/krugozor`. */
  link: string;
  /** Whether the player tops the table of the day so far. */
  leading: boolean;
  /** Words under the cup when leading. */
  leaderLabel: string;
  /** «топ-3», «топ-N%» or praise beside the game name for a player who is not the lead, with or without a crown; set by ShareImage. */
  rank?: { crown: boolean; label: string };
}

/** Кругозор: the orbs and hearts of each quiz. */
export interface KrugozorHero {
  kind: "krugozor";
  /** One row per quiz: its title, orbs and hearts left. */
  rows: ReadonlyArray<{ title: string; parts: ReadonlyArray<OrbPart>; hearts: number }>;
  /** Hearts every quiz starts with. */
  maxHearts: number;
}

/** How close a flight landed to the mystery city, by the thresholds of the route picture. */
export type LegBucket = "near" | "warm" | "far" | "miss";

/** «Куда летим?»: one node per flight, coloured by closeness; no map. */
export interface FlightsHero {
  kind: "flights";
  /** Closeness after each flight. */
  legs: ReadonlyArray<LegBucket>;
  /** Whether the last flight found the city. */
  found: boolean;
  /** Words of the legend, in the order near, warm, far, miss. */
  legend: readonly [string, string, string, string];
}

/** Акросстих: the shape of the fact as empty cells, and one dot per clue. */
export interface AcrosticHero {
  kind: "acrostic";
  /** Words of the fact: `null` is a letter cell, a string is a punctuation mark shown in the game from the start. */
  words: ReadonlyArray<ReadonlyArray<string | null>>;
  /** How each clue was answered. */
  marks: ReadonlyArray<"typed" | "opened" | "given">;
  /** Whether the day was given up. */
  gaveUp: boolean;
  /** Words of the legend, in the order typed, opened, given. */
  legend: readonly [string, string, string];
  /** Outline of the picture of the fact's source article; null or missing when there is none. Browser only. */
  art?: LineArt | null;
}

/** A tile of Которыб: the outcome of one article. */
export type CatchTile = "win" | "half" | "lose" | "skip" | null;

/** Line art of one article picture: a bit per pixel, row by row. */
export interface LineArt {
  width: number;
  height: number;
  /** 1 where a line is drawn. */
  bits: ReadonlyArray<number>;
}

/** Которыб: one tile per article, optionally with the outline of its picture. */
export interface KotorybHero {
  kind: "kotoryb";
  tiles: ReadonlyArray<CatchTile>;
  /** Outline of each article picture; null draws the plain tile. Filled in the browser only. */
  outlines: ReadonlyArray<LineArt | null>;
}

/** State of one empty letter tile of the anagram. */
export type AnagramCell = "empty" | "opened" | "solved" | "final" | "lost";

/** Anagram: three rows of empty tiles, two source words and the answer. */
export interface AnagramHero {
  kind: "anagram";
  rows: ReadonlyArray<{ label: string; cells: ReadonlyArray<AnagramCell> }>;
}

/** A board game: the empty grid with its public clues (Akari, Kakuro, Troix: a plain grid; Nurikabe: its numbers; Star Battle: the stars per line). */
export interface BoardHero {
  /** Train Tracks, Battleships, or one of the logic puzzles. */
  kind: "tracks" | "fleet" | "grid" | "akari" | "islands" | "stars" | "kakuro";
  rows: number;
  cols: number;
  rowClues: ReadonlyArray<number>;
  colClues: ReadonlyArray<number>;
  /** Train Tracks: the two entrances, `[row, col, side]`. */
  exits: ReadonlyArray<readonly [number, number, "N" | "E" | "S" | "W"]>;
  /** Battleships: ship lengths, longest first. */
  fleet: ReadonlyArray<number>;
  /** Caption above the fleet. */
  fleetLabel: string;
  /** Nurikabe: the numbers inside the grid, `[row, col, number]`. */
  numbers?: ReadonlyArray<readonly [number, number, number]>;
}

/** One column of «Кто хочет стать криллионером?»: the step reached on one prompt. */
export interface KrillionerColumn {
  /** Step 0..15; 0 is a wrong answer or a timeout. */
  step: number;
  /** CSS colour of the prompt's stage of the road. */
  color: string;
  /** Whether the answer was the golden one. */
  golden: boolean;
}

/** «Кто хочет стать криллионером?»: one row of columns per played mode, no answers. */
export interface KrillionerHero {
  kind: "krillioner";
  /** One group per mode: its name, its result and a column per prompt. */
  groups: ReadonlyArray<{ label: string; total: string; columns: ReadonlyArray<KrillionerColumn> }>;
  /** Highest step: a full column. */
  top: number;
}

/** One prompt on the picture with answers: the player's answer, its share and sum, and the column data. */
export interface KrillionerRow extends KrillionerColumn {
  /** The player's answer, or «Время вышло». */
  answer: string;
  /** Share of players such as «0,3%»; empty when unknown or on a timeout. */
  share: string;
  /** Roubles of the prompt, such as «+ 8 000 ₽». */
  sum: string;
}

/**
 * «Кто хочет стать криллионером?» with answers (PURGATORY_PLAN § 6): per played mode a list of numbered rows, the
 * modes side by side. The one picture that names answers: the player picks it on purpose.
 */
export interface KrillionerRowsHero {
  kind: "krillioner-rows";
  groups: ReadonlyArray<{ label: string; total: string; rows: ReadonlyArray<KrillionerRow> }>;
  /** Highest step: a full bar. */
  top: number;
}

/** The game-specific middle of a picture. */
export type ShareHero =
  | KrugozorHero
  | FlightsHero
  | AcrosticHero
  | KotorybHero
  | AnagramHero
  | KrillionerHero
  | KrillionerRowsHero
  | BoardHero;

/** The game's mascot on the picture: glad after a good day, upset after a bad one. */
export interface ShareMascot {
  /** Game id, as on the hub. */
  game: string;
  mood: "good" | "bad";
}

/** Everything one result picture shows. Plain data: no answers, no names of articles or cities (except the Krillioner picture with answers, which the player picks on purpose). */
export interface ShareCard {
  frame: ShareFrame;
  hero: ShareHero;
  /** The mascot drawn on the picture; missing draws none. */
  mascot?: ShareMascot;
  /** Name of the PNG file. */
  fileName: string;
}
