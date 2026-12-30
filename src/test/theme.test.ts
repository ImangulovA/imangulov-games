import { describe, expect, it } from "vitest";

import {
  followsTheme,
  nextThemeMode,
  parseThemeMode,
  resolveTheme,
  THEME_SCRIPT,
  themeCookie,
  themeModeFromCookies,
} from "@/lib/theme";

describe("theme", () => {
  it("reads a stored mode, auto when nothing valid", () => {
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("auto")).toBe("auto");
    expect(parseThemeMode("blue")).toBe("auto");
    expect(parseThemeMode(null)).toBe("auto");
    expect(themeModeFromCookies("ig-lang=en; ig-theme=dark")).toBe("dark");
    expect(themeModeFromCookies("ig-lang=en")).toBe("auto");
  });

  it("stores light and dark for ten years and clears the cookie for auto", () => {
    expect(themeCookie("dark")).toContain("ig-theme=dark");
    expect(themeCookie("dark")).toContain("max-age=315360000");
    expect(themeCookie("auto")).toContain("max-age=0");
  });

  it("follows the system in auto and keeps Которыб light", () => {
    expect(resolveTheme("auto", true, "/")).toBe("dark");
    expect(resolveTheme("auto", false, "/")).toBe("light");
    expect(resolveTheme("dark", false, "/krugozor")).toBe("dark");
    expect(resolveTheme("light", true, "/krugozor")).toBe("light");
    expect(resolveTheme("dark", true, "/kotoryb")).toBe("light");
    expect(resolveTheme("dark", true, "/kotoryb/archive")).toBe("light");
    expect(followsTheme("/kotorybx")).toBe(true);
  });

  it("walks auto, dark, light", () => {
    expect(nextThemeMode("auto")).toBe("dark");
    expect(nextThemeMode("dark")).toBe("light");
    expect(nextThemeMode("light")).toBe("auto");
  });

  it("head script reads the same cookie and keeps Которыб light", () => {
    expect(THEME_SCRIPT).toContain('"ig-theme"');
    expect(THEME_SCRIPT).toContain(String.raw`/^\/kotoryb(\/.*)?$/u.test(location.pathname)`);
  });
});
