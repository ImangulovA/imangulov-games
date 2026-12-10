import { describe, expect, it } from "vitest";

import { briefLine, streaksLine } from "@/components/account/FriendsPage";
import { badgeText, requestsWord } from "@/components/game/AccountControl";
import type { Friend } from "@/lib/account/friends";
import { inviteMessage, inviteUrl } from "@/lib/account/friends";
import { HEAT_WEEKS, heatmap, overallStats, topGames } from "@/lib/account/my-stats";
import type { PlayedDay } from "@/lib/account/my-stats";
import { PROFILE_GAMES } from "@/lib/account/profile-stats";
import { plural, shortDate } from "@/lib/account/words";

const LINK = "https://imangulov.uk/u/friends?invite=abcdefghijklmnop";
// Thursday 10 December 2026, noon local time.
const NOW = new Date(2026, 11, 10, 12).getTime();

function day(offset: number): number {
  return new Date(2026, 11, 10 - offset, 10).getTime();
}

function played(game: string, when: number): PlayedDay {
  return {
    doneIdx: null,
    finished: true,
    game,
    idx: 0,
    last: when,
    ms: 0,
    sharedDone: null,
    sharedIdx: 0,
    solved: true,
    when,
  };
}

function gameAt(position: number): { id: string; legacyId: string; name: string } {
  const game = PROFILE_GAMES[position];
  if (game === undefined) {
    throw new Error("missing game");
  }
  return game;
}

describe("plural", () => {
  it("picks the Russian form", () => {
    const forms = [1, 2, 5, 11, 21, 22, 25, 111].map((count) => plural(count, "день", "дня", "дней"));
    expect(forms).toStrictEqual(["день", "дня", "дней", "дней", "день", "дня", "дней", "дней"]);
  });
});

describe("shortDate", () => {
  it("drops the year of the current year only", () => {
    expect(shortDate(new Date(2026, 11, 5).getTime(), NOW)).toBe("5 декабря");
    expect(shortDate(new Date(2025, 0, 3).getTime(), NOW)).toContain("2025");
  });
});

describe("account badge", () => {
  it("caps the count and words it", () => {
    expect([badgeText(3), badgeText(9), badgeText(10)]).toStrictEqual(["3", "9", "9+"]);
    expect([requestsWord(1), requestsWord(3), requestsWord(7)]).toStrictEqual(["заявка", "заявки", "заявок"]);
  });
});

describe("inviteMessage", () => {
  it("names at most three games", () => {
    expect(inviteMessage(["А", "Б", "В", "Г"], LINK)).toBe(
      `Привет! Я играю в ежедневные паззлы на сайте imangulov.uk, и советую тебе поиграть в «А», «Б» и «В». Добавь меня в друзья: ${LINK}`,
    );
    expect(inviteMessage(["А"], LINK)).toContain("поиграть в «А». ");
    expect(inviteMessage([], LINK)).toContain("советую тебе тоже поиграть.");
  });

  it("links to the friends page", () => {
    expect(inviteUrl("abcdefghijklmnop")).toBe(LINK);
  });
});

describe("friends lines", () => {
  it("shows the brief of a player", () => {
    expect(briefLine({ first: null, games: 0, solved: 0 })).toBe("Пока без результатов в таблицах");
    expect(briefLine({ first: new Date(2026, 10, 2).getTime(), games: 2, solved: 21 })).toBe(
      "Играет с 2 ноября · решено 21 выпуск в 2 играх",
    );
  });

  it("lists running streaks, longest first", () => {
    const first = gameAt(0);
    const second = gameAt(1);
    const friend: Friend = {
      avatar: null,
      brief: { first: null, games: 0, solved: 0 },
      games: [
        { game: first.legacyId, lastDate: null, lastDay: null, streak: 2 },
        { game: second.legacyId, lastDate: null, lastDay: null, streak: 5 },
        { game: "unknown", lastDate: null, lastDay: null, streak: 9 },
      ],
      id: "0123456789abcdef",
      name: "Таня",
      profile: true,
      since: 0,
    };
    expect(streaksLine(friend)).toBe(`Серии: ${second.name}: 5, ${first.name}: 2`);
    expect(streaksLine({ ...friend, games: [] })).toBeNull();
  });
});

describe("my stats", () => {
  const first = gameAt(0);
  const second = gameAt(1);
  const days = [
    played(first.id, day(0)),
    played(second.id, day(0)),
    played(first.id, day(1)),
    played(first.id, day(400)),
  ];

  it("counts days played and calendar days", () => {
    const overall = overallStats(days, NOW);
    expect([overall.played, overall.days]).toStrictEqual([4, 3]);
  });

  it("builds 16 weeks ending this week", () => {
    const map = heatmap(days, NOW);
    expect(map.weeks).toHaveLength(HEAT_WEEKS);
    const last = map.weeks.at(-1) ?? [];
    // Monday..Sunday: the 10th is a Thursday, so Friday on is in the future.
    expect(last.map((cell) => cell.future)).toStrictEqual([false, false, false, false, true, true, true]);
    expect(last[3]?.today).toBe(true);
    expect(last[3]?.count).toBe(2);
    expect(last[2]?.count).toBe(1);
    // The day 400 days ago is outside the map.
    expect(map.total).toBe(3);
    const captions = map.months.map((month) => month.column);
    expect(captions.every((column, position) => position === 0 || column - (captions[position - 1] ?? 0) >= 3)).toBe(
      true,
    );
  });

  it("puts the most played games first", () => {
    expect(topGames(days, 1)).toStrictEqual([first.name]);
    expect(topGames(days)).toStrictEqual([first.name, second.name]);
  });
});
