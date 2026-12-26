/**
 * The previous (SvelteKit) design stays live under /alt/ on the same origin:
 * the imangulov.uk front-door Worker strips /alt and proxies GitHub Pages.
 * Maps a page of this app to the same page of the old design.
 */
export const OLD_DESIGN_PREFIX = "/alt";

/**
 * Которыб is the old ru-catfishing; every other game kept its folder name.
 * @param segment first path segment of this app's page
 * @returns the game's folder in the old design
 */
function oldGameFolder(segment: string): string {
  if (segment === "kotoryb") {
    return "ru-catfishing";
  }
  return segment;
}

/**
 * @param pathname this app's path, e.g. "/kotoryb/archive"
 * @param search query string with its "?", or ""
 * @returns the same page of the old design under /alt/
 */
export function oldDesignHref(pathname: string, search: string): string {
  const parts = pathname.split("/").filter((part) => part !== "");
  const first = parts[0];
  if (first === undefined) {
    return `${OLD_DESIGN_PREFIX}/`;
  }
  if (first === "devlog" || first === "retired") {
    // The old design has no changelog and no games archive: its home page is the nearest.
    return `${OLD_DESIGN_PREFIX}/`;
  }
  if (first === "inspirations") {
    return `${OLD_DESIGN_PREFIX}/inspirations.html`;
  }
  const game = oldGameFolder(first);
  const rest = parts.slice(1).join("/");
  return `${OLD_DESIGN_PREFIX}/${game}/${rest}${search}`;
}
