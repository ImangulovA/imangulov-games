import { describe, expect, it } from "vitest";

import type { GameStats } from "@/lib/account/friends";
import {
  compareLines,
  formatAverage,
  PROFILE_GAMES,
  profileGames,
  statLines,
} from "@/lib/account/profile-stats";

function stats(game: string, over: Partial<GameStats> = {}): GameStats {
  return { avgMs: 65_000, avgScore: 3.5, bestMs: 41_000, days: 4, game, solved: 3, ...over };
}

describe("profile stats", () => {
  it("prints averages the Russian way", () => {
    expect(formatAverage(3)).toBe("3");
    expect(formatAverage(3.25)).toBe("3,3");
  });

  it("maps every profile game to a results key", () => {
    const kotoryb = PROFILE_GAMES.find((game) => game.id === "kotoryb");
    expect(kotoryb?.legacyId).toBe("rucatfish");
    expect(PROFILE_GAMES.length).toBeGreaterThanOrEqual(8);
  });

  it("formats a game's lines with share, times and score", () => {
    expect(statLines("krugozor", stats("x"))).toEqual([
      { label: "Дней сыграно", value: "4" },
      { label: "Решено", value: "75% (3 из 4)" },
      { label: "Среднее время", value: "1:05" },
      { label: "Лучшее время", value: "0:41" },
      { label: "Орбы в среднем", value: "3,5" },
    ]);
  });

  it("flips negative scores and leaves out missing lines", () => {
    const lines = statLines("kuda-letim", stats("x", { avgMs: null, avgScore: -4, bestMs: null }));
    expect(lines.map((line) => line.label)).toEqual([
      "Дней сыграно",
      "Решено",
      "Перелёты в среднем",
    ]);
    expect(lines[2]?.value).toBe("4");
    expect(statLines("train-tracks", stats("x")).map((line) => line.label)).not.toContain(
      "Очки в среднем",
    );
  });

  it("fills a dash for a line only one player has", () => {
    const lines = compareLines("krugozor", stats("x"), stats("x", { avgMs: null, bestMs: null }));
    expect(lines.find((line) => line.label === "Среднее время")).toEqual({
      label: "Среднее время",
      mine: "—",
      theirs: "1:05",
    });
    expect(lines.find((line) => line.label === "Решено")?.theirs).toBe("75%");
  });

  it("keeps hub order and, when comparing, only games both played", () => {
    const [first, second] = PROFILE_GAMES;
    if (first === undefined || second === undefined) {
      throw new Error("no games");
    }
    const theirs = [stats(second.legacyId), stats(first.legacyId)];
    expect(profileGames(theirs, null).map((item) => item.game.id)).toEqual([first.id, second.id]);
    const both = profileGames(theirs, [stats(second.legacyId), stats(first.legacyId, { days: 0 })]);
    expect(both.map((item) => item.game.id)).toEqual([second.id]);
  });
});
