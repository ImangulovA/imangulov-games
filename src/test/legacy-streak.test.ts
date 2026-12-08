import { beforeEach, describe, expect, it, vi } from "vitest";

import { streakOf } from "@/lib/games/progress";
import { computeStreak, countsForStreak, legacyStreak } from "@/lib/legacy/streak";
import type { StreakDay } from "@/lib/legacy/streak";

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();

  public get length(): number {
    return this.items.size;
  }

  public clear(): void {
    this.items.clear();
  }

  public getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  public key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }

  public removeItem(key: string): void {
    this.items.delete(key);
  }

  public setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
});

function played(idx: number, doneIdx: number | null = idx): StreakDay {
  return { doneIdx, idx };
}

function pair(days: ReadonlyArray<StreakDay>, today: number, puzzles?: ReadonlyArray<number>): Array<number> {
  const streak = computeStreak(days, today, puzzles === undefined ? null : new Set(puzzles));
  return [streak.current, streak.max];
}

describe("streak rule of the originals (platform/streak.test.mjs)", () => {
  it("counts a day finished on its date or the next one only", () => {
    expect(countsForStreak(played(5, 5))).toBe(true);
    expect(countsForStreak(played(5, 6))).toBe(true);
    expect(countsForStreak(played(5, 7))).toBe(false);
    expect(countsForStreak(played(5, null))).toBe(false);
    expect(countsForStreak(played(5, 4))).toBe(false);
  });

  it("computes current and best streaks", () => {
    expect(pair([], 10)).toStrictEqual([0, 0]);
    expect(pair([played(8), played(9), played(10)], 10)).toStrictEqual([3, 3]);
    expect(pair([played(8), played(9)], 10)).toStrictEqual([2, 2]);
    expect(pair([played(7), played(8)], 10)).toStrictEqual([2, 2]);
    expect(pair([played(5), played(6)], 10)).toStrictEqual([0, 2]);
    expect(pair([played(8), played(9, 10), played(10)], 10)).toStrictEqual([3, 3]);
    expect(pair([played(5), played(6), played(7, 12), played(8), played(9)], 10)).toStrictEqual([2, 2]);
    expect(pair([played(1), played(2), played(3), played(4), played(7), played(8)], 9)).toStrictEqual([2, 4]);
    expect(pair([played(-1), played(0)], 0)).toStrictEqual([2, 2]);
  });

  it("skips days with no puzzle", () => {
    expect(pair([played(4), played(5), played(7)], 7, [4, 5, 7])).toStrictEqual([3, 3]);
    expect(pair([played(4), played(5), played(7)], 7)).toStrictEqual([1, 2]);
    expect(pair([played(1), played(2)], 6, [0, 1, 2])).toStrictEqual([2, 2]);
  });
});

const anchor = { day: 1, month: 0, year: 2026 };

function at(index: number, hour: number): number {
  return new Date(2026, 0, 1 + index, hour).getTime();
}

describe("streak from the original records", () => {
  it("reads finishedAt as a local date and leaves archive catch-up out", () => {
    localStorage.setItem("krugozor-ru_day8", JSON.stringify({ finished: true, finishedAt: at(8, 9), started: true }));
    localStorage.setItem("krugozor-ru_day9", JSON.stringify({ finished: true, finishedAt: at(10, 1), started: true }));
    localStorage.setItem("krugozor-ru_day10", JSON.stringify({ finished: true, finishedAt: at(10, 2), started: true }));
    localStorage.setItem("krugozor-ru_day6", JSON.stringify({ finished: true, finishedAt: at(10, 3), started: true }));
    localStorage.setItem("worldplay-ru_day10", JSON.stringify({ finished: true, finishedAt: at(10, 3), started: true }));
    const streak = legacyStreak("krugozor-ru", anchor, 10);
    expect(streak.current).toBe(3);
    expect(streak.counted).toStrictEqual([8, 9, 10]);
  });

  it("falls back to the live flag and ignores records never started", () => {
    localStorage.setItem("acrostic-ru_day3", JSON.stringify({ finished: true, live: true, started: true }));
    localStorage.setItem("acrostic-ru_day4", JSON.stringify({ finished: true, live: false, started: true }));
    localStorage.setItem("acrostic-ru_day5", JSON.stringify({ finished: true, live: true }));
    expect(legacyStreak("acrostic-ru", anchor, 5).counted).toStrictEqual([3]);
  });
});

describe("days taken by score", () => {
  it("counts an unfinished taken day by the date it was started", () => {
    localStorage.setItem("krugozor-ru_day8", JSON.stringify({ finished: true, live: true, started: true }));
    localStorage.setItem("krugozor-ru_day9", JSON.stringify({ finished: false, live: true, started: true }));
    localStorage.setItem("krugozor-ru_day10", JSON.stringify({ finished: false, live: true, started: true }));
    expect(legacyStreak("krugozor-ru", anchor, 10).current).toBe(1);
    expect(legacyStreak("krugozor-ru", anchor, 10, new Set([9, 10])).current).toBe(3);
  });

  it("does not count a taken day caught up from the archive", () => {
    const late = Date.UTC(2026, 0, 20, 12);
    localStorage.setItem("krugozor-ru_day3", JSON.stringify({ finished: false, started: true, startedAt: late }));
    expect(legacyStreak("krugozor-ru", anchor, 19, new Set([3])).counted).toStrictEqual([]);
  });
});

describe("hub streak", () => {
  it("counts days taken by score as finished", () => {
    const progress = {
      days: {
        krugozor: {
          "4": { finished: true, state: null, summary: "" },
          "5": { finished: false, state: null, summary: "" },
        },
      },
      legacySeen: {},
      rulesSeen: [],
    };
    expect(streakOf(progress, "krugozor", 5)).toBe(1);
    expect(streakOf(progress, "krugozor", 5, new Set([5]))).toBe(2);
  });
});
