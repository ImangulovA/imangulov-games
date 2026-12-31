import { describe, expect, it } from "vitest";

import { anagramShareText } from "@/lib/games/anagram";
import { boardShareText } from "@/lib/games/share-rows";
import { shareText } from "@/lib/game/share";
import {
  isLeading,
  isTopTenth,
  leadCup,
  pictureRank,
  placeLine,
  standingOf,
  topPercent,
} from "@/lib/results/lead";
import { withRank } from "@/lib/share-image/common";
import type { ShareCard } from "@/lib/share-image/types";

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
    // Same steps as the picture: 3/40 -> top 3; 4/40 = 10% -> top 10%; 11/100 -> top 25%; 50/100 -> top 50%.
    expect(placeLine({ place: 1, players: 5 }, false)).toBe("Пока вы лидируете");
    expect(placeLine({ place: 3, players: 40 }, false)).toBe("Вы в топ-3");
    expect(placeLine({ place: 3, players: 5 }, false)).toBe("Вы в топ-3");
    expect(placeLine({ place: 4, players: 40 }, false)).toBe("Вы в топ-10%");
    expect(placeLine({ place: 10, players: 100 }, false)).toBe("Вы в топ-10%");
    expect(placeLine({ place: 11, players: 100 }, false)).toBe("Вы в топ-25%");
    expect(placeLine({ place: 50, players: 100 }, false)).toBe("Вы в топ-50%");
    expect(placeLine({ place: 51, players: 100 }, false)).toBe("Отличная работа!");
    expect(placeLine({ place: null, players: 5 }, false)).toBe("Игроков: 5");
    expect(placeLine({ place: 1, players: 5 }, true)).toBe("You're in the lead so far");
    expect(placeLine({ place: 2, players: 40 }, true)).toBe("You're in the top 3");
    expect(placeLine({ place: 20, players: 100 }, true)).toBe("You're in the top 25%");
    expect(placeLine({ place: 90, players: 100 }, true)).toBe("Great job!");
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

const rankOf = (place: number, players: number): ReturnType<typeof pictureRank> =>
  pictureRank(standingOf({ place, players }));

describe("standing marks on share pictures", () => {
  it("leaves the leader to the cup and marks nothing unknown", () => {
    expect(rankOf(1, 50)).toBeNull();
    expect(pictureRank(standingOf(null))).toBeNull();
    expect(pictureRank(standingOf({ place: null, players: 50 }))).toBeNull();
  });

  it("writes «топ-3» for places 2 and 3, crowned only in the top 10%", () => {
    // 3/40 = 7.5% -> crown; 2/5 = 40% -> no crown (the share text gets no 👑 either).
    expect(rankOf(3, 40)).toEqual({ crown: true, tier: { kind: "podium" } });
    expect(rankOf(2, 5)).toEqual({ crown: false, tier: { kind: "podium" } });
    expect(rankOf(4, 40)).not.toEqual(expect.objectContaining({ tier: { kind: "podium" } }));
  });

  it("rounds the place up to the first of 10%, 25%, 50%", () => {
    // 10/100 = 10% -> top 10% crowned; 11/100 -> top 25%; 25/100 -> top 25%; 26/100 -> top 50%; 50/100 -> top 50%.
    expect(rankOf(10, 100)).toEqual({ crown: true, tier: { kind: "percent", percent: 10 } });
    expect(rankOf(11, 100)).toEqual({ crown: false, tier: { kind: "percent", percent: 25 } });
    expect(rankOf(25, 100)).toEqual({ crown: false, tier: { kind: "percent", percent: 25 } });
    expect(rankOf(26, 100)).toEqual({ crown: false, tier: { kind: "percent", percent: 50 } });
    expect(rankOf(50, 100)).toEqual({ crown: false, tier: { kind: "percent", percent: 50 } });
  });

  it("praises everyone below the top half", () => {
    // 51/100 = 51% -> praise; 4/4 = 100% -> praise.
    expect(rankOf(51, 100)).toEqual({ crown: false, tier: { kind: "praise" } });
    expect(rankOf(4, 4)).toEqual({ crown: false, tier: { kind: "praise" } });
  });

  it("writes the mark into the picture's frame in its language", () => {
    const card: ShareCard = {
      fileName: "x.png",
      frame: {
        caption: "",
        headline: "8/12",
        leaderLabel: "Лидер дня",
        leading: false,
        link: "imangulov.uk/krugozor",
        note: "",
        subtitle: "",
        title: "Кругозор",
        tone: "text",
      },
      hero: { kind: "krugozor", maxHearts: 3, rows: [] },
    };
    expect(withRank(card, standingOf({ place: 3, players: 40 }), "ru").frame.rank).toEqual({
      crown: true,
      label: "топ-3",
    });
    expect(withRank(card, standingOf({ place: 4, players: 40 }), "en").frame.rank).toEqual({
      crown: true,
      label: "top 10%",
    });
    expect(withRank(card, standingOf({ place: 8, players: 40 }), "ru").frame.rank).toEqual({
      crown: false,
      label: "топ-25%",
    });
    expect(withRank(card, standingOf({ place: 30, players: 40 }), "ru").frame.rank).toEqual({
      crown: false,
      label: "Отличная работа!",
    });
    expect(withRank(card, standingOf({ place: 30, players: 40 }), "en").frame.rank?.label).toBe("Great job!");
    expect(withRank(card, standingOf({ place: 1, players: 40 }), "ru")).toBe(card);
  });
});
