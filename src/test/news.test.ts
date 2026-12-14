import { beforeEach, describe, expect, it, vi } from "vitest";

import { HUB_GAMES } from "@/lib/hub/games";
import { markNewsSeen, NEWS, unseenNewsOf } from "@/lib/games/news";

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

  it("shows the kuda letim ranking note once", () => {
    expect(unseenNewsOf("kuda-letim")?.id).toBe("kuda-letim-rank-hints-first");
    expect(unseenNewsOf("battleships")).toBeNull();
    markNewsSeen("kuda-letim-rank-hints-first");
    expect(unseenNewsOf("kuda-letim")).toBeNull();
  });

  it("shows only items marked inGame inside games; the rest live on /devlog", () => {
    expect(NEWS.some((item) => item.inGame !== true && item.games.includes("akrosstih"))).toBe(true);
    expect(unseenNewsOf("akrosstih")).toBeNull();
  });

  it("lists items newest first", () => {
    const dates = NEWS.map((item) => item.date);
    expect(dates).toEqual(dates.toSorted().toReversed());
  });
});
