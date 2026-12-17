import { describe, expect, it } from "vitest";

import { gameLangOf, hasEnglishPage, langCookie, langFromCookies, parseLang } from "@/lib/lang";
import { languageOnFirstVisit } from "@/lib/onboarding";

describe("first-visit language question", () => {
  it("asks a browser with no language and no played day", () => {
    expect(languageOnFirstVisit(false, [])).toBe("ask");
    expect(languageOnFirstVisit(false, ["ig-analytics-off", "games_preview_v1"])).toBe("ask");
  });

  it("keeps a returning player on Russian without asking", () => {
    expect(languageOnFirstVisit(false, ["battleships_day190"])).toBe("ru");
    expect(languageOnFirstVisit(false, ["ru-catfishing_day12"])).toBe("ru");
  });

  it("never asks once a language is stored", () => {
    expect(languageOnFirstVisit(true, [])).toBeNull();
    expect(languageOnFirstVisit(true, ["anagram_day3"])).toBeNull();
  });
});

describe("language of a game", () => {
  it("follows the site only in the English games", () => {
    expect(gameLangOf("train-tracks", "en")).toBe("en");
    expect(gameLangOf("battleships", "en")).toBe("en");
    expect(gameLangOf("train-tracks", "ru")).toBe("ru");
    expect(gameLangOf("krugozor", "en")).toBe("ru");
  });

  it("keeps Anagram Daily English on the Russian site", () => {
    expect(gameLangOf("anagram-daily", "ru")).toBe("en");
  });
});

describe("language cookie", () => {
  it("reads back what it writes", () => {
    const line = langCookie("en");
    expect(line.startsWith("ig-lang=en;")).toBe(true);
    expect(langFromCookies(`a=1; ${line.split(";")[0] ?? ""}; b=2`)).toBe("en");
  });

  it("ignores missing and unknown values", () => {
    expect(langFromCookies("")).toBeNull();
    expect(langFromCookies("ig-lang=de")).toBeNull();
    expect(parseLang(null)).toBeNull();
  });
});

describe("pages with an English interface", () => {
  it("covers the hub, the English games and the account", () => {
    expect(hasEnglishPage("/")).toBe(true);
    expect(hasEnglishPage("/train-tracks")).toBe(true);
    expect(hasEnglishPage("/battleships/archive")).toBe(true);
    expect(hasEnglishPage("/u/friends")).toBe(true);
  });

  it("leaves the Russian games out", () => {
    expect(hasEnglishPage("/krugozor")).toBe(false);
    expect(hasEnglishPage("/ru-anagram-daily")).toBe(false);
    expect(hasEnglishPage("/devlog")).toBe(false);
  });
});
