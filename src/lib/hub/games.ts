import akariGood from "@/assets/mascots/akari-good.webp";
import akrosstih from "@/design-system/reading-room/assets/akrosstih.webp";
import anagramma from "@/design-system/reading-room/assets/anagramma.webp";
import battleships from "@/design-system/reading-room/assets/battleships.webp";
// The hub illustration of Какуро is its mascot's calm pose until a clay card picture is drawn.
import kakuro from "@/assets/mascots/kakuro-good.webp";
import kotoryb from "@/design-system/reading-room/assets/kotoryb-hook.webp";
import krugozor from "@/design-system/reading-room/assets/krugozor.webp";
import krillioner from "@/assets/krillioner/shrimp-joy.webp";
import kudaLetim from "@/design-system/reading-room/assets/kuda-letim.webp";
import trainTracks from "@/design-system/reading-room/assets/train-tracks.webp";
// Stand-in until Troix gets its own card illustration: the mascot's good pose (art: Tatiana Pridchenko).
import troix from "@/assets/mascots/troix-good.webp";
// Stand-in until a clay illustration exists: the mascot (art: Tatiana Pridchenko).
import nurikabe from "@/assets/mascots/nurikabe-good.webp";
// Stand-in until the card has its own clay illustration: the calm pose of the prototype's mascot.
import starBattle from "@/assets/mascots/star-battle-good.webp";
import { KOTORYB_ANCHOR } from "@/lib/game/calendar";
import {
  KRILLIONER_ANCHOR,
  KRILLIONER_IT_EDITION,
  KRILLIONER_NAMES,
  KRILLIONER_PATH,
} from "@/lib/games/krillioner";
import type { Anchor } from "@/lib/game/calendar";
import { EN_GAMES } from "@/lib/lang";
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
  | "/akari"
  | typeof KRILLIONER_PATH
  | "/krillioner-it";

/** Kind of game, shown on its card and used by the hub filter and the «Мои игры» checklist. */
export type GameTag = "logic" | "word" | "trivia";

/** Kinds in the order of the filter. */
export const GAME_TAGS: ReadonlyArray<GameTag> = ["logic", "word", "trivia"];

/** Words of each kind: one game on its card, the group in the filter, the checklist button. */
export const TAG_WORDS: Readonly<
  Record<Lang, Readonly<Record<GameTag, { card: string; group: string; add: string }>>>
> = {
  en: {
    logic: { add: "Add logic games", card: "logic", group: "Logic" },
    trivia: { add: "Add trivia games", card: "trivia", group: "Trivia" },
    word: { add: "Add word games", card: "word", group: "Word" },
  },
  ru: {
    logic: { add: "Добавить логические", card: "логическая", group: "Логические" },
    trivia: { add: "Добавить тривию", card: "тривия", group: "Тривия" },
    word: { add: "Добавить словесные", card: "словесная", group: "Словесные" },
  },
};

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
  /** Whether the card carries the «Автор рекомендует» badge; such games stand first, after the new ones. */
  isPick?: boolean;
  /** Whether the game is rebuilt inside this visualisation. */
  local: boolean;
  /** Address of the game's prototype here, or null when it only exists on the live site. */
  route: GameRoute | null;
  /** Kinds of the game; a game can be of several. */
  tags: ReadonlyArray<GameTag>;
  /** Name and line of the English interface, for the games in `EN_GAMES` (`src/lib/lang.ts`). */
  en?: { name: string; tagline: string };
  /**
   * Whether the author no longer looks after the game: it leaves the hub list for the games archive (`/retired`), its
   * days stay playable.
   */
  retired?: boolean;
}

/** Day 0 of Akari: day 1 is 20 December 2026 (months count from 0). */
export const AKARI_ANCHOR: Anchor = { day: 19, month: 11, year: 2026 };

/** Day 0 of Nurikabe: day 1 of its schedule is 20 December 2026 (month is 0-based). */
const NURIKABE_ANCHOR: Anchor = { day: 19, month: 11, year: 2026 };

/** Games of the hub, in the order of the page: the new game, the author's picks, then the rest. */
export const HUB_GAMES: ReadonlyArray<HubGame> = [
  {
    anchor: KRILLIONER_IT_EDITION.anchor,
    archive: "archive",
    color: "var(--pb-game-kuda-letim)",
    id: KRILLIONER_IT_EDITION.id,
    tags: ["trivia"],
    // Placeholder until the IT Edition's own art (Amal and Tatiana, 2026-12-30).
    illustration: krillioner,
    isNew: true,
    local: false,
    en: {
      name: KRILLIONER_IT_EDITION.names.en,
      tagline: "Questions on IT, AI and data: the rarer your valid answer, the more money it pays.",
    },
    name: KRILLIONER_IT_EDITION.names.ru,
    path: `${KRILLIONER_IT_EDITION.path}/`,
    route: KRILLIONER_IT_EDITION.path,
    tagline: "Вопросы про IT, ИИ и данные: чем реже ваш верный ответ, тем больше денег.",
  },
  {
    anchor: KRILLIONER_ANCHOR,
    archive: "archive",
    // The blue of the studio, as on the game's own pages (`src/components/games/krillioner/colors.ts`).
    color: "var(--pb-game-kuda-letim)",
    id: "krillioner",
    tags: ["trivia"],
    // The shrimp contestant of the game's studio (art: Tatiana Pridchenko).
    illustration: krillioner,
    isNew: true,
    local: false,
    en: {
      name: KRILLIONER_NAMES.en,
      tagline:
        "A timed poll: one mode pays for the rarest answer, the other for the most common one.",
    },
    name: KRILLIONER_NAMES.ru,
    path: `${KRILLIONER_PATH}/`,
    route: KRILLIONER_PATH,
    tagline:
      "Опрос на время: в одном режиме платят за самый редкий ответ, в другом за самый частый.",
  },
  {
    anchor: { day: 4, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-krugozor)",
    id: "krugozor",
    tags: ["trivia"],
    illustration: krugozor,
    isNew: false,
    isPick: true,
    local: false,
    name: "Кругозор",
    path: "/krugozor/",
    route: "/krugozor",
    tagline: "Четыре короткие викторины в день: соберите 6 шаров из 12.",
  },
  {
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-akrosstih)",
    id: "akrosstih",
    tags: ["word", "trivia"],
    illustration: akrosstih,
    isNew: false,
    isPick: true,
    local: false,
    name: "Акросстих",
    path: "/acrosstikh/",
    route: "/acrosstikh",
    tagline: "Разгадайте подсказки: первые буквы ответов сложатся в скрытый факт.",
  },
  {
    anchor: AKARI_ANCHOR,
    archive: "archive",
    color: "var(--pb-game-akari)",
    id: "akari",
    tags: ["logic"],
    // Stand-in until the game has its own clay illustration.
    illustration: akariGood,
    isNew: false,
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
    anchor: { day: 5, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-kuda-letim)",
    id: "kuda-letim",
    tags: ["word", "trivia"],
    illustration: kudaLetim,
    isNew: false,
    local: false,
    name: "Куда летим?",
    path: "/destination_unknown/",
    route: "/destination_unknown",
    tagline: "Найдите загаданный город, перелетая между городами и читая подсказки.",
  },
  {
    // Day 1 is 20 December 2026 (months count from 0).
    anchor: { day: 19, month: 11, year: 2026 },
    archive: "archive",
    color: "var(--pb-game-troix)",
    id: "troix",
    tags: ["logic"],
    illustration: troix,
    isNew: false,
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
    tags: ["logic"],
    illustration: nurikabe,
    isNew: false,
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
    tags: ["logic"],
    illustration: starBattle,
    isNew: false,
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
    tags: ["logic"],
    illustration: kakuro,
    isNew: false,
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
    tags: ["logic"],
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
    tags: ["logic"],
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
    tags: ["trivia"],
    illustration: kotoryb,
    isNew: false,
    local: true,
    name: "Которыб",
    path: "/ru-catfishing/",
    // Retired 2026-12-26: the days the generator already built still open one a day, unchecked by the author.
    retired: true,
    route: "/kotoryb",
    tagline: "Угадайте статью Википедии по её категориям.",
  },
  {
    anchor: { day: 6, month: 6, year: 2026 },
    archive: "#archive",
    color: "var(--pb-game-anagramma)",
    id: "anagramma",
    tags: ["word"],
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
    tags: ["word"],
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
 * The games of the hub list in a language: the English site keeps its English games, retired games are left out.
 *
 * @param lang - Language of the site.
 * @returns The games, in hub order.
 */
export function hubGamesIn(lang: Lang): ReadonlyArray<HubGame> {
  return HUB_GAMES.filter(
    (game) => game.retired !== true && (lang !== "en" || EN_GAMES.has(game.id)),
  );
}

/** Games the author no longer looks after, listed on the games archive page (`/retired`). */
export const RETIRED_GAMES: ReadonlyArray<HubGame> = HUB_GAMES.filter(
  (game) => game.retired === true,
);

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

/**
 * The kinds the given games have, in the filter's order; a kind no game has is left out.
 *
 * @param games - Games on the page.
 * @returns Their kinds.
 */
export function tagsOf(games: ReadonlyArray<Pick<HubGame, "tags">>): Array<GameTag> {
  return GAME_TAGS.filter((tag) => games.some((game) => game.tags.includes(tag)));
}

/**
 * The games of one kind, or all of them when no kind is picked.
 *
 * @param games - Games on the page.
 * @param tag - Picked kind, or null for all.
 * @returns The games of that kind, in the same order.
 */
export function gamesOfTag<T extends Pick<HubGame, "tags">>(
  games: ReadonlyArray<T>,
  tag: GameTag | null,
): Array<T> {
  return tag === null ? [...games] : games.filter((game) => game.tags.includes(tag));
}

/**
 * Ticks every game of one kind on top of the ticked ones.
 *
 * @param ticked - Ids ticked now.
 * @param games - Games of the checklist.
 * @param tag - Kind to add.
 * @returns Ticked ids, the kind's games added at the end.
 */
export function withTag(
  ticked: ReadonlyArray<string>,
  games: ReadonlyArray<Pick<HubGame, "id" | "tags">>,
  tag: GameTag,
): Array<string> {
  const added = games.flatMap((game) =>
    game.tags.includes(tag) && !ticked.includes(game.id) ? [game.id] : [],
  );
  return [...ticked, ...added];
}
