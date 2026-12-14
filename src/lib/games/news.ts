/**
 * Changes a returning player should hear about once, inside the game they touch. Newest first. The same list can
 * feed a public changelog page later, so keep each text readable on its own.
 */
export interface NewsItem {
  /** Stable id: the key stored once the player has seen the note. Never reuse one. */
  id: string;
  /** Day the change went live, `YYYY-MM-DD`. */
  date: string;
  /** Hub game ids (`src/lib/hub/games.ts`) the note shows in. */
  games: ReadonlyArray<string>;
  /** The note, one or two short sentences in the game's language. */
  text: string;
}

export const NEWS: ReadonlyArray<NewsItem> = [
  {
    date: "2026-12-14",
    games: ["kuda-letim"],
    id: "kuda-letim-rank-hints-first",
    text: "Теперь в таблице результатов сначала сравниваем подсказки (без подсказок выше всех), а потом перелёты. Места за прошлые дни тоже пересчитались, извините за перестановку.",
  },
];

const SEEN_KEY = "ig-news-seen";

function readSeen(): ReadonlyArray<string> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * The newest note of a game the player has not seen yet.
 *
 * @param game - Hub game id.
 * @returns The note, or null when there is none or storage is unavailable.
 */
export function unseenNewsOf(game: string): NewsItem | null {
  if (typeof window === "undefined") {
    return null;
  }
  const seen = new Set(readSeen());
  return NEWS.find((item) => item.games.includes(game) && !seen.has(item.id)) ?? null;
}

/**
 * Remembers that the player has seen a note, so it does not show again.
 *
 * @param id - The note's id.
 */
export function markNewsSeen(id: string): void {
  try {
    const seen = readSeen();
    if (!seen.includes(id)) {
      window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, id]));
    }
  } catch {
    // Private mode or full storage: the note may show again, which is harmless.
  }
}
