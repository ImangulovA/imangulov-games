import akariGood from "@/assets/mascots/akari-good.webp";
import akrosstih from "@/design-system/reading-room/assets/akrosstih.webp";
import anagramma from "@/design-system/reading-room/assets/anagramma.webp";
import battleships from "@/design-system/reading-room/assets/battleships.webp";
// The hub illustration of Какуро is its mascot's calm pose until a clay card picture is drawn.
import kakuro from "@/assets/mascots/kakuro-good.webp";
import kotoryb from "@/design-system/reading-room/assets/kotoryb-hook.webp";
import krugozor from "@/design-system/reading-room/assets/krugozor.webp";
import kudaLetim from "@/design-system/reading-room/assets/kuda-letim.webp";
import trainTracks from "@/design-system/reading-room/assets/train-tracks.webp";
// Stand-in until Troix gets its own card illustration: the mascot's good pose (art: Tatiana Pridchenko).
import troix from "@/assets/mascots/troix-good.webp";
// Stand-in until a clay illustration exists: the mascot (art: Tatiana Pridchenko).
import nurikabe from "@/assets/mascots/nurikabe-good.webp";
// Stand-in until the card has its own clay illustration: the calm pose of the prototype's mascot.
import starBattle from "@/assets/mascots/star-battle-good.webp";
import { KOTORYB_ANCHOR } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import type { Lang } from "@/lib/lang";

/** Address of the live site with the games that are not rebuilt in this visualisation. */
export const LIVE_SITE = "https://imangulov.uk";

/** Addresses of the games rebuilt here; they mirror the paths of the live site. */
export type GameRoute =
  | "/kotoryb"
  | "/krugozor"
  | "/destination_unknown"
  | "/acrosstikh"
  | "/train-tracks"
  | "/battleships"
  | "/troix"
  | "/nurikabe"
  | "/star-battle"
  | "/kakuro"
  | "/ru-anagram-daily"
  | "/anagram-daily"
  | "/akari";

/** One game of the hub. */
export interface HubGame {
  /** Stable id. */
  id: string;
  /** Name on the card. */
  name: string;
  /** What the game is, in one line. */
  tagline: string;
  /** Pastel token of the game. */
  color: string;
  /** Clay illustration. */
  illustration: string;
  /** Path of the game on the live site. */
  path: string;
  /** Where the archive lives, relative to the game. */
  archive: string;
  /** Date of day 0. */
  anchor: Anchor;
  /** Whether the game is marked as new. */
  isNew: boolean;
  /** Whether the game is rebuilt inside this visualisation. */
  local: boolean;
  /** Address of the game's prototype here, or null when it only exists on the live site. */
  route: GameRoute | null;
  /** Name and line of the English interface, for the games in `EN_GAMES` (`src/lib/lang.ts`). */
  en?: { name: string; tagline: string };
}

/** Day 0 of Akari: day 1 is 20 December 2026 (months count from 0). */
export const AKARI_ANCHOR: Anchor = { day: 19, month: 11, year: 2026 };

/** Day 0 of Nurikabe: day 1 of its schedule is 20 December 2026 (month is 0-based). */
const NURIKABE_ANCHOR: Anchor = { day: 19, month: 11, year: 2026 };

/** Games of the hub, in the order of the original site. */
export const HUB_GAMES: ReadonlyArray<HubGame> = [
  {
    anchor: AKARI_ANCHOR,
    archive: "archive",
    color: "var(--pb-game-akari)",
    id: "akari",
    // Stand-in until the game has its own clay illustration.
    illustration: akariGood,
    isNew: true,
    local: false,
    en: {
      name: "Akari",
      tagline: "Light every white cell, never let one bulb light another, and match the numbers.",
    },
    name: "Akari",
    path: "/akari/",
    route: "/akari",
    tagline: "Осветите все белые клетки, не освещая лампочку другой лампочкой, и сведите числа.",
  },
  {
    anchor: { day: 4, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-krugozor)",
    id: "krugozor",
    illustration: krugozor,
    isNew: true,
    local: false,
    name: "Кругозор",
    path: "/krugozor/",
    route: "/krugozor",
    tagline: "Четыре короткие викторины в день: соберите 6 шаров из 12.",
  },
  {
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-kuda-letim)",
    id: "kuda-letim",
    illustration: kudaLetim,
    isNew: true,
    local: false,
    name: "Куда летим?",
    path: "/destination_unknown/",
    route: "/destination_unknown",
    tagline: "Найдите загаданный город, перелетая между городами и читая подсказки.",
  },
  {
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-akrosstih)",
    id: "akrosstih",
    illustration: akrosstih,
    isNew: true,
    local: false,
    name: "Акросстих",
    path: "/acrosstikh/",
    route: "/acrosstikh",
    tagline: "Разгадайте подсказки: первые буквы ответов сложатся в скрытый факт.",
  },
  {
    // Day 1 is 20 December 2026 (months count from 0).
    anchor: { day: 19, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-troix)",
    id: "troix",
    illustration: troix,
    isNew: true,
    local: false,
    en: {
      name: "Troix",
      tagline: "A logic puzzle with three symbols: X, O and I.",
    },
    name: "Troix",
    path: "/troix/",
    route: "/troix",
    tagline: "Логическая головоломка с тремя символами: X, O и I.",
  },
  {
    anchor: NURIKABE_ANCHOR,
    archive: "archive",
    color: "var(--pb-game-nurikabe)",
    id: "nurikabe",
    illustration: nurikabe,
    isNew: true,
    local: false,
    en: {
      name: "Nurikabe",
      tagline: "Paint one wall so that the numbers keep islands of their size.",
    },
    name: "Нурикаби",
    path: "/nurikabe/",
    route: "/nurikabe",
    tagline: "Закрасьте стену так, чтобы вокруг чисел остались острова нужного размера.",
  },
  {
    // Day 1 of the schedule is 20 December 2026.
    anchor: { day: 19, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-star-battle)",
    id: "star-battle",
    illustration: starBattle,
    isNew: true,
    local: false,
    en: {
      name: "Star Battle",
      tagline: "Stars in every row, column and region, and no two touch.",
    },
    name: "Звёздная битва",
    path: "/star-battle/",
    route: "/star-battle",
    tagline: "Звёзды в каждой строке, столбце и области, и никакие две не касаются.",
  },
  {
    anchor: { day: 19, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-kakuro)",
    id: "kakuro",
    illustration: kakuro,
    isNew: true,
    local: false,
    en: {
      name: "Kakuro",
      tagline: "A crossword of digits: every run adds up to its sum, with no repeats.",
    },
    name: "Какуро",
    path: "/kakuro/",
    route: "/kakuro",
    tagline: "Кроссворд из цифр: суммы в строках и столбцах, без повторов внутри слова.",
  },
  {
    anchor: { day: 3, month: 6, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-train-tracks)",
    id: "train-tracks",
    illustration: trainTracks,
    isNew: false,
    local: false,
    en: {
      name: "Train Tracks",
      tagline: "Draw one rail line from entrance to exit.",
    },
    name: "Рельсы-рельсы",
    path: "/train-tracks/",
    route: "/train-tracks",
    tagline: "Проложите одну железную дорогу от входа до выхода.",
  },
  {
    anchor: { day: 3, month: 6, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-battleships)",
    id: "battleships",
    illustration: battleships,
    isNew: false,
    local: false,
    en: {
      name: "Battleships",
      tagline: "Find the hidden fleet from the row and column clues.",
    },
    name: "Морской бой",
    path: "/battleships/",
    route: "/battleships",
    tagline: "Найдите спрятанный флот по подсказкам у строк и столбцов.",
  },
  {
    anchor: KOTORYB_ANCHOR,
    archive: "archive",
    color: "var(--pb-game-kotoryb)",
    id: "kotoryb",
    illustration: kotoryb,
    isNew: false,
    local: true,
    name: "Которыб",
    path: "/ru-catfishing/",
    route: "/kotoryb",
    tagline: "Угадайте статью Википедии по её категориям.",
  },
  {
    anchor: { day: 6, month: 6, year: 2026 },
    archive: "#archive",
    color: "var(--pb-game-anagramma)",
    id: "anagramma",
    illustration: anagramma,
    isNew: false,
    local: false,
    name: "Анаграмма дня",
    path: "/ru-anagram-daily/",
    route: "/ru-anagram-daily",
    tagline: "Две подсказки, два слова — соберите из их букв третье.",
  },
  {
    anchor: { day: 5, month: 6, year: 2026 },
    archive: "#archive",
    color: "var(--pb-game-anagramma)",
    id: "anagram-daily",
    illustration: anagramma,
    isNew: false,
    local: false,
    en: {
      name: "Anagram Daily",
      tagline: "Two clues, two words: anagram all their letters into a third.",
    },
    name: "Anagram Daily",
    path: "/anagram-daily/",
    route: "/anagram-daily",
    tagline: "Та же анаграмма дня, но на английском.",
  },
];

/**
 * A game with the name and line of the given language.
 *
 * @param game - Game of the hub.
 * @param lang - Language of the interface.
 * @returns The game, renamed when it has English words and the language is English.
 */
export function localGame(game: HubGame, lang: Lang): HubGame {
  return lang === "en" && game.en !== undefined ? { ...game, ...game.en } : game;
}

/**
 * Finds a game of the hub by its id.
 *
 * @param id - Game id.
 * @returns The game.
 */
export function hubGame(id: string): HubGame {
  const game = HUB_GAMES.find((candidate) => candidate.id === id);
  if (game === undefined) {
    throw new Error(`Unknown game: ${id}`);
  }
  return game;
}
