import { describe, expect, it } from "vitest";

import { anagramShareText } from "@/lib/games/anagram";
import { boardShareText } from "@/lib/games/share-rows";
import { shareText } from "@/lib/game/share";
import { isLeading, isTopTenth, leadCup, placeLine, topPercent } from "@/lib/results/lead";

const ordinal = (place: number): string => `${String(place)}th`;

describe("lead in the table of the day", () => {
  it("counts only first place as leading", () => {
    expect(isLeading({ place: 1, players: 4 })).toBe(true);
    expect(isLeading({ place: 2, players: 4 })).toBe(false);
    expect(isLeading({ place: null, players: 4 })).toBe(false);
    expect(isLeading(null)).toBe(false);
    expect(leadCup(true)).toBe(" 🏆");
    expect(leadCup(false)).toBe("");
  });

  it("crowns the top 10% but not the leader, who keeps the cup", () => {
    expect(isTopTenth({ place: 10, players: 100 })).toBe(true);
    expect(isTopTenth({ place: 11, players: 100 })).toBe(false);
    expect(isTopTenth({ place: 1, players: 5 })).toBe(false);
    expect(isTopTenth({ place: null, players: 100 })).toBe(false);
    expect(isTopTenth(null)).toBe(false);
    expect(leadCup(false, true)).toBe(" 👑");
    expect(leadCup(true, true)).toBe(" 🏆");
    expect(topPercent(12, 100)).toBe(12);
    expect(topPercent(2, 7)).toBe(29);
  });

  it("says the place in the top 10%, the percent in the top 50% and praise below", () => {
    expect(placeLine({ place: 1, players: 5 }, false, ordinal)).toBe("Пока вы лидируете");
    expect(placeLine({ place: 3, players: 40 }, false, ordinal)).toBe("Вы — 3-й из 40");
    expect(placeLine({ place: 10, players: 100 }, false, ordinal)).toBe("Вы — 10-й из 100");
    expect(placeLine({ place: 11, players: 100 }, false, ordinal)).toBe("Вы в топ-11%");
    expect(placeLine({ place: 50, players: 100 }, false, ordinal)).toBe("Вы в топ-50%");
    expect(placeLine({ place: 51, players: 100 }, false, ordinal)).toBe("Отличная работа");
    expect(placeLine({ place: 3, players: 5 }, false, ordinal)).toBe("Отличная работа");
    expect(placeLine({ place: null, players: 5 }, false, ordinal)).toBe("Игроков: 5");
    expect(placeLine({ place: 1, players: 5 }, true, ordinal)).toBe("You're in the lead so far");
    expect(placeLine({ place: 2, players: 40 }, true, ordinal)).toBe("You placed 2th of 40");
    expect(placeLine({ place: 20, players: 100 }, true, ordinal)).toBe("You're in the top 20%");
    expect(placeLine({ place: 90, players: 100 }, true, ordinal)).toBe("Great job");
  });

  it("puts time, score and the cup into the board games' share text", () => {
    const base = {
      badge: "🚢✅",
      day: 158,
      elapsedMs: 151_000,
      leading: true,
      link: "https://imangulov.uk/battleships",
      size: "8×8",
      tier: "🟠",
    };
    expect(boardShareText({ ...base, score: "50/50" })).toBe(
      "https://imangulov.uk/battleships #158\n🚢✅ 🟠 8×8 · 2:31 · 50/50 🏆",
    );
    expect(boardShareText({ ...base, badge: "🚂✅", elapsedMs: 0, leading: false })).toBe(
      "https://imangulov.uk/battleships #158\n🚂✅ 🟠 8×8",
    );
    expect(boardShareText({ ...base, leading: false, topTenth: true })).toBe(
      "https://imangulov.uk/battleships #158\n🚢✅ 🟠 8×8 · 2:31 👑",
    );
  });

  it("adds the cup to the anagram and Которыб texts only when leading", () => {
    expect(anagramShareText("https://x/a/", 5, 17.5, "🔍", true)).toBe(
      "https://x/a/\n#5 -- 17.5/20 🐗🤯 🔍 🏆",
    );
    expect(anagramShareText("https://x/a/", 5, 17.5, "🔍", false, true)).toBe(
      "https://x/a/\n#5 -- 17.5/20 🐗🤯 🔍 👑",
    );
    expect(anagramShareText("https://x/a/", 5, 17.5, "🔍")).toBe(
      "https://x/a/\n#5 -- 17.5/20 🐗🤯 🔍",
    );
    const record = { guesses: [], live: true, results: ["win", "lose"] as const };
    expect(shareText(7, { ...record, results: [...record.results] }, true).split("\n")[0]).toBe(
      "https://imangulov.uk/ru-catfishing · день 7 · 1/2 🏆",
    );
  });
});
