/** Language of the site's interface. */
export type Lang = "ru" | "en";

/** Cookie with the chosen language; the server reads it so the first paint is already in that language. */
export const LANG_COOKIE = "ig-lang";

const COOKIE_MAX_AGE_S = 10 * 365 * 24 * 60 * 60;

/** Games with an English interface. Only these are listed on the English hub. */
export const EN_GAMES: ReadonlySet<string> = new Set(["train-tracks", "battleships", "anagram-daily", "troix"]);
export const EN_GAMES: ReadonlySet<string> = new Set([
  "train-tracks",
  "battleships",
  "anagram-daily",
  "akari",
  "nurikabe",
]);
export const EN_GAMES: ReadonlySet<string> = new Set(["train-tracks", "battleships", "star-battle", "anagram-daily"]);
export const EN_GAMES: ReadonlySet<string> = new Set(["train-tracks", "battleships", "kakuro", "anagram-daily"]);

/** Games whose content is English whatever the site's language. */
const ALWAYS_EN: ReadonlySet<string> = new Set(["anagram-daily"]);

/**
 * Addresses that have an English interface: the hub, the changelog, the English games with their pages, and the account
 * pages.
 */
const EN_PATHS = [/^\/$/u, /^\/devlog$/u, /^\/(train-tracks|battleships|anagram-daily|troix)(\/.*)?$/u, /^\/u(\/.*)?$/u];
const EN_PATHS = [/^\/$/u, /^\/devlog$/u, /^\/(train-tracks|battleships|anagram-daily|akari)(\/.*)?$/u, /^\/u(\/.*)?$/u];
const EN_PATHS = [/^\/$/u, /^\/devlog$/u, /^\/(train-tracks|battleships|anagram-daily|nurikabe)(\/.*)?$/u, /^\/u(\/.*)?$/u];
const EN_PATHS = [/^\/$/u, /^\/devlog$/u, /^\/(train-tracks|battleships|star-battle|anagram-daily)(\/.*)?$/u, /^\/u(\/.*)?$/u];
const EN_PATHS = [/^\/$/u, /^\/devlog$/u, /^\/(train-tracks|battleships|kakuro|anagram-daily)(\/.*)?$/u, /^\/u(\/.*)?$/u];

/**
 * Reads a stored language.
 *
 * @param value - Raw cookie value.
 * @returns The language, or null when nothing valid was stored.
 */
export function parseLang(value: string | null | undefined): Lang | null {
  return value === "ru" || value === "en" ? value : null;
}

/**
 * Finds the language cookie in a `document.cookie` string.
 *
 * @param cookies - All cookies, as `document.cookie` gives them.
 * @returns The stored language, or null.
 */
export function langFromCookies(cookies: string): Lang | null {
  for (const part of cookies.split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === LANG_COOKIE) {
      return parseLang(value);
    }
  }
  return null;
}

/**
 * The cookie line that stores a language for ten years on the whole site.
 *
 * @param lang - Language to store.
 * @returns Value for `document.cookie`.
 */
export function langCookie(lang: Lang): string {
  return `${LANG_COOKIE}=${lang}; path=/; max-age=${String(COOKIE_MAX_AGE_S)}; samesite=lax`;
}

/**
 * Language of a game's interface: Anagram Daily is always English, the other English games follow the site, the rest
 * are Russian.
 *
 * @param game - Game id, as on the hub.
 * @param site - Language chosen for the site.
 * @returns The language of the game's screens.
 */
export function gameLangOf(game: string, site: Lang): Lang {
  if (ALWAYS_EN.has(game)) {
    return "en";
  }
  return EN_GAMES.has(game) ? site : "ru";
}

/**
 * Whether a page has an English interface; choosing English anywhere else leads to the hub.
 *
 * @param pathname - Address of the page.
 * @returns Whether the page can be shown in English.
 */
export function hasEnglishPage(pathname: string): boolean {
  return EN_PATHS.some((pattern) => pattern.test(pathname));
}

/** Title and description of a page, for its head. */
export interface PageText {
  /** Browser tab title. */
  title: string;
  /** Meta description. */
  description: string;
}

/**
 * Picks the head text of a page in the stored language.
 *
 * @param stored - The stored language, null when none was chosen.
 * @param ru - Russian text.
 * @param en - English text.
 * @returns The text to show.
 */
export function pageText(stored: Lang | null | undefined, ru: PageText, en: PageText): PageText {
  return stored === "en" ? en : ru;
}
