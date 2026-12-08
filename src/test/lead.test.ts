import { describe, expect, it } from "vitest";

import { anagramShareText } from "@/lib/games/anagram";
import { boardShareText } from "@/lib/games/share-rows";
import { shareText } from "@/lib/game/share";
import { isLeading, leadCup, placeLine } from "@/lib/results/lead";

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

  it("says «Пока вы лидируете» on first place and the place otherwise", () => {
    expect(placeLine({ place: 1, players: 5 }, false, ordinal)).toBe("Пока вы лидируете");
    expect(placeLine({ place: 3, players: 5 }, false, ordinal)).toBe("Вы — 3-й из 5");
    expect(placeLine({ place: null, players: 5 }, false, ordinal)).toBe("Игроков: 5");
    expect(placeLine({ place: 1, players: 5 }, true, ordinal)).toBe("You're in the lead so far");
  });

  it("puts time, score and the cup into the board games' share text", () => {
    const base = {
      badge: "🚢✅",
      day: 158,
      elapsedMs: 151_000,
      leading: true,
      link: "https://imangulov.uk/battleships",
      score: "50/50",
      size: "8×8",
      tier: "🟠",
    };
    expect(boardShareText(base)).toBe(
      "https://imangulov.uk/battleships #158\n🚢✅ 🟠 8×8 · 2:31 · 50/50 🏆",
    );
    expect(
      boardShareText({ ...base, badge: "🚂✅", elapsedMs: 0, leading: false, score: undefined }),
    ).toBe("https://imangulov.uk/battleships #158\n🚂✅ 🟠 8×8");
  });

  it("adds the cup to the anagram and Которыб texts only when leading", () => {
    expect(anagramShareText("https://x/a/", 5, 17.5, "🔍", true)).toBe(
      "https://x/a/\n#5 -- 17.5/20 🐗🤯 🔍 🏆",
    );
    const record = { guesses: [], live: true, results: ["win", "lose"] as const };
    expect(shareText(7, { ...record, results: [...record.results] }, true).split("\n")[0]).toBe(
      "https://imangulov.uk/ru-catfishing · день 7 · 1/2 🏆",
    );
  });
});
