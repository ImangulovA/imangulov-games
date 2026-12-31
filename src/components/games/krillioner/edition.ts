import { createContext, useContext } from "react";

import { KRILLIONER_EDITION } from "@/lib/games/krillioner";
import type { KrillionerEdition } from "@/lib/games/krillioner";

/**
 * Edition the game's pages show: the main one unless a route of the IT Edition wraps them in a provider
 * (`src/routes/krillioner-it.tsx`).
 */
export const EditionContext = createContext<Readonly<KrillionerEdition>>(KRILLIONER_EDITION);

/**
 * The edition of the page.
 *
 * @returns The edition.
 */
export function useEdition(): Readonly<KrillionerEdition> {
  return useContext(EditionContext);
}
