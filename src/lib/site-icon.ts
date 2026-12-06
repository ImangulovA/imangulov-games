import { HUB_GAMES } from "@/lib/hub/games";

const HOME_ICON = "/icons/home.svg";

/**
 * The tab icon for a page: the game's own icon on its pages, the hub squares elsewhere.
 * @param pathname The page path, e.g. "/krugozor/archive".
 * @returns The icon URL.
 */
export function siteIconHref(pathname: string): string {
  const game = HUB_GAMES.find(
    ({ route }) => route !== null && (pathname === route || pathname.startsWith(`${route}/`)),
  );
  return game === undefined ? HOME_ICON : `/icons/${game.id}.svg`;
}
