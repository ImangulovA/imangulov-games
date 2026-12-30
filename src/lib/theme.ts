/**
 * Colour theme of the site: light, dark, or the system's («auto», the default).
 *
 * The choice lives in a cookie so the server can render an explicit choice right away. For «auto» the server cannot
 * know the system setting, so a small script in the page head (`THEME_SCRIPT`) puts `data-theme` on `<html>` before
 * the first paint. CSS only ever looks at `html[data-theme="dark"]`.
 */
export type ThemeMode = "auto" | "light" | "dark";

/** The theme the page is actually drawn in. */
export type Theme = "light" | "dark";

/** Cookie with the chosen mode; absent means «auto». */
export const THEME_COOKIE = "ig-theme";

const COOKIE_MAX_AGE_S = 10 * 365 * 24 * 60 * 60;

/** Pages that stay light whatever the choice: the retired Которыб was never given a dark look. */
const LIGHT_ONLY = /^\/kotoryb(\/.*)?$/u;

/** The order the header button walks through. */
const NEXT_MODE: Record<ThemeMode, ThemeMode> = { auto: "dark", dark: "light", light: "auto" };

/**
 * Reads a stored mode.
 *
 * @param value - Raw cookie value.
 * @returns The mode; «auto» when nothing valid was stored.
 */
export function parseThemeMode(value: string | null | undefined): ThemeMode {
  return value === "light" || value === "dark" ? value : "auto";
}

/**
 * Finds the theme cookie in a `document.cookie` string.
 *
 * @param cookies - All cookies, as `document.cookie` gives them.
 * @returns The stored mode.
 */
export function themeModeFromCookies(cookies: string): ThemeMode {
  for (const part of cookies.split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === THEME_COOKIE) {
      return parseThemeMode(value);
    }
  }
  return "auto";
}

/**
 * The cookie line that stores a mode for ten years on the whole site; «auto» clears it.
 *
 * @param mode - Mode to store.
 * @returns Value for `document.cookie`.
 */
export function themeCookie(mode: ThemeMode): string {
  const maxAge = mode === "auto" ? 0 : COOKIE_MAX_AGE_S;
  return `${THEME_COOKIE}=${mode}; path=/; max-age=${String(maxAge)}; samesite=lax`;
}

/**
 * Whether a page follows the chosen theme.
 *
 * @param pathname - Address of the page.
 * @returns False for the pages that always stay light.
 */
export function followsTheme(pathname: string): boolean {
  return !LIGHT_ONLY.test(pathname);
}

/**
 * The theme a page is drawn in.
 *
 * @param mode - The chosen mode.
 * @param systemDark - Whether the system asks for dark.
 * @param pathname - Address of the page.
 * @returns Light or dark.
 */
export function resolveTheme(mode: ThemeMode, systemDark: boolean, pathname: string): Theme {
  if (!followsTheme(pathname)) {
    return "light";
  }
  if (mode === "auto") {
    return systemDark ? "dark" : "light";
  }
  return mode;
}

/**
 * The mode after the current one, for the header button: auto → dark → light → auto.
 *
 * @param mode - Current mode.
 * @returns The next mode.
 */
export function nextThemeMode(mode: ThemeMode): ThemeMode {
  return NEXT_MODE[mode];
}

/**
 * Runs in the page head before the first paint: the same rule as `resolveTheme`, written out by hand because it
 * cannot import anything.
 */
export const THEME_SCRIPT = `(function(){try{var m="auto",c=document.cookie.split(";");for(var i=0;i<c.length;i++){var p=c[i].trim().split("=");if(p[0]==="${THEME_COOKIE}"&&(p[1]==="light"||p[1]==="dark")){m=p[1];}}var d=m==="dark"||(m==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(${LIGHT_ONLY.toString()}.test(location.pathname)){d=false;}document.documentElement.setAttribute("data-theme",d?"dark":"light");}catch(e){}})();`;
