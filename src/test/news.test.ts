import { beforeEach, describe, expect, it, vi } from "vitest";

import { HUB_GAMES } from "@/lib/hub/games";
import { markNewsSeen, NEWS, newsIn, newsLink, NOTES_SINCE, unseenNewsOf } from "@/lib/games/news";
import { EN_GAMES } from "@/lib/lang";

/**
 * Minimal storage: the test environment has no localStorage of its own.
 *
 * @returns An empty in-memory storage.
 */
function memoryStorage(): Pick<Storage, "getItem" | "setItem"> {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

describe("game news notes", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", memoryStorage());
  });

  it("uses unique ids and only real game ids", () => {
    const ids = new Set(HUB_GAMES.map((game) => game.id));
    expect(new Set(NEWS.map((item) => item.id)).size).toBe(NEWS.length);
    for (const item of NEWS) {
      expect(item.date).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
      for (const game of item.games) {
        expect(ids.has(game)).toBe(true);
      }
    }
  });

  it("shows each game's newest note once, then nothing older", () => {
    expect(unseenNewsOf("kuda-letim")?.id).toBe("kuda-letim-rank-hints-first");
    expect(unseenNewsOf("akrosstih")?.id).toBe("akrosstih-hints");
    markNewsSeen("kuda-letim");
    expect(unseenNewsOf("kuda-letim")).toBeNull();
    expect(unseenNewsOf("akrosstih")?.id).toBe("akrosstih-hints");
    markNewsSeen("akrosstih");
    expect(unseenNewsOf("akrosstih")).toBeNull();
  });

  it("never shows items written before notes existed", () => {
    const old = NEWS.flatMap((item) => item.games).find((game) =>
      NEWS.every((item) => !item.games.includes(game) || item.date < NOTES_SINCE),
    );
    expect(old).toBeDefined();
    expect(unseenNewsOf(old ?? "")).toBeNull();
    const hub = unseenNewsOf(null);
    expect(hub === null || hub.date >= NOTES_SINCE).toBe(true);
  });

  it("keeps the first note seen for players who saw it under its bare id", () => {
    localStorage.setItem("ig-news-seen", JSON.stringify(["kuda-letim-rank-hints-first"]));
    expect(unseenNewsOf("kuda-letim")).toBeNull();
  });

  it("gives English text to every item about the whole site or an English game, and only to those", () => {
    for (const item of NEWS) {
      const english = item.games.length === 0 || item.games.some((game) => EN_GAMES.has(game));
      expect(item.en !== undefined, item.id).toBe(english);
    }
  });

  it("shows English notes only from items with English text", () => {
    expect(newsIn("en").every((item) => item.en !== undefined)).toBe(true);
    expect(unseenNewsOf("akrosstih", "en")).toBeNull();
    expect(unseenNewsOf(null, "en")?.en).toBeDefined();
  });

  it("shows an item marked onHub on the hub, not inside its games, and on the Russian hub only without English", () => {
    const item = NEWS.find((each) => each.id === "kotoryb-retired");
    expect(item?.onHub).toBe(true);
    expect(unseenNewsOf("kotoryb")?.id).not.toBe("kotoryb-retired");
    // The hub shows its newest item: kotoryb-retired until a newer site-wide item (dark-theme) came after it.
    const onHub = unseenNewsOf(null);
    expect(onHub?.date !== undefined && onHub.date >= (item?.date ?? "")).toBe(true);
    expect(onHub?.games.length === 0 || onHub?.onHub === true).toBe(true);
    expect(unseenNewsOf(null, "en")?.id).not.toBe("kotoryb-retired");
    markNewsSeen(null);
    expect(unseenNewsOf(null)).toBeNull();
  });

  it("lists items newest first", () => {
    const dates = NEWS.map((item) => item.date);
    expect(dates).toEqual(dates.toSorted().toReversed());
  });

  it("gives links full https URLs, in English on the English site when there is one", () => {
    for (const item of NEWS.filter((each) => each.link !== undefined)) {
      for (const link of [newsLink(item, "ru"), newsLink(item, "en")]) {
        expect(link?.href).toMatch(/^https:\/\//);
        expect(link?.label).not.toBe("");
      }
      expect(newsLink(item, "en")).toEqual(item.link?.en ?? item.link?.ru);
    }
    expect(newsLink({ date: "2026-12-29", games: [], id: "x", text: "x" }, "ru")).toBeNull();
  });
});
