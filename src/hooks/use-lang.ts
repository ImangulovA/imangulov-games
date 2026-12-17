import { createContext, useContext } from "react";

import { gameLangOf } from "@/lib/lang";
import type { Lang } from "@/lib/lang";

/** The site's language and the way to change it. */
export interface LangState {
  /** Language of the interface. */
  lang: Lang;
  /** Whether the visitor has a stored language (the first-visit question is not needed). */
  chosen: boolean;
  /** Stores a language for this browser and shows the site in it. */
  choose: (lang: Lang) => void;
}

/** Provided once, in the root route. */
export const LangContext = createContext<LangState>({
  choose: () => {
    // Outside the root route there is nothing to switch.
  },
  chosen: true,
  lang: "ru",
});

/**
 * The site's language.
 *
 * @returns Language, whether it was chosen, and the setter.
 */
export function useLang(): LangState {
  return useContext(LangContext);
}

/**
 * Language of one game's screens (`gameLangOf`).
 *
 * @param game - Game id, as on the hub.
 * @returns The language.
 */
export function useGameLang(game: string): Lang {
  return gameLangOf(game, useLang().lang);
}
