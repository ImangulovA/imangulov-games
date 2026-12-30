import { createContext, useContext } from "react";

import type { Theme, ThemeMode } from "@/lib/theme";

/** The site's colour theme and the way to change it. */
export interface ThemeState {
  /** What the visitor chose: auto follows the system. */
  mode: ThemeMode;
  /** What the page is drawn in now. */
  theme: Theme;
  /** Stores a mode for this browser and redraws the page in it. */
  choose: (mode: ThemeMode) => void;
}

/** Provided once, in the root route. */
export const ThemeContext = createContext<ThemeState>({
  choose: () => {
    // Outside the root route there is nothing to switch.
  },
  mode: "auto",
  theme: "light",
});

/**
 * The site's colour theme.
 *
 * @returns The chosen mode, the theme in use, and the setter.
 */
export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}
