/**
 * Games of the test hub /purgatory: logic-puzzle prototypes served as static pages from `public/purgatory/`
 * (copied by `bun run sync:purgatory`). A game moves to the main hub once it has its own route here.
 */

import { z } from "zod";

/** What a prototype keeps in localStorage: solved puzzle ids as keys. */
const SOLVED = z.record(z.string(), z.unknown());

/** One prototype on /purgatory. */
export interface PurgatoryGame {
  /** Sandbox folder and mascot file prefix. */
  id: string;
  /** Name on the card, as the prototype calls itself. */
  name: string;
  /** What the game is, in one line. */
  tagline: string;
  /** Pastel token of the game. */
  color: string;
  /** localStorage key where the prototype keeps solved puzzle ids. */
  solvedKey: string;
  /** Puzzles in the prototype. */
  total: number;
}

/**
 * Address of a prototype page.
 *
 * @param game - The game.
 * @returns The path.
 */
export function purgatoryPath(game: Pick<PurgatoryGame, "id">): string {
  return `/purgatory/${game.id}`;
}

/**
 * Picture of the game's mascot in one of its poses (art: Tatiana Pridchenko).
 *
 * @param game - The game.
 * @param pose - The pose.
 * @returns The path of the picture.
 */
export function purgatoryMascot(game: Pick<PurgatoryGame, "id">, pose: "good" | "think" | "win"): string {
  return `/purgatory/assets/mascots/${game.id}-${pose}.webp`;
}

export const PURGATORY_GAMES: ReadonlyArray<PurgatoryGame> = [
  {
    color: "var(--pb-game-akari)",
    id: "akari",
    name: "Akari",
    solvedKey: "akari-solved",
    tagline: "Расставьте лампочки так, чтобы осветить всё поле и не осветить другую лампочку.",
    total: 30,
  },
  {
    color: "var(--pb-game-nurikabe)",
    id: "nurikabe",
    name: "Нурикаби",
    solvedKey: "nk-solved",
    tagline: "Закрасьте стену так, чтобы вокруг чисел остались острова нужного размера.",
    total: 30,
  },
  {
    color: "var(--pb-game-kakuro)",
    id: "kakuro",
    name: "Какуро",
    solvedKey: "kakuro-solved",
    tagline: "Кроссворд из цифр: суммы в строках и столбцах, без повторов внутри слова.",
    total: 30,
  },
  {
    color: "var(--pb-game-star-battle)",
    id: "star-battle",
    name: "Звёздная битва",
    solvedKey: "sb-solved",
    tagline: "Звёзды в каждой строке, столбце и области, и никакие две не касаются.",
    total: 30,
  },
  {
    color: "var(--pb-game-troix)",
    id: "troix",
    name: "Troix",
    solvedKey: "troix-solved",
    tagline: "X, O и I поровну в каждой строке и столбце, без трёх одинаковых подряд.",
    total: 30,
  },
];

/**
 * Counts the puzzles the player solved in a prototype, from the prototype's own localStorage record.
 *
 * @param raw - The stored JSON (an object keyed by puzzle id), or null.
 * @returns Number of solved puzzles; 0 when the record is missing or broken.
 */
export function solvedCount(raw: string | null): number {
  if (raw === null) {
    return 0;
  }
  try {
    const parsed = SOLVED.safeParse(JSON.parse(raw));
    return parsed.success ? Object.keys(parsed.data).length : 0;
  } catch {
    return 0;
  }
}
