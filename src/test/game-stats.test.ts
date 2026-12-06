import { describe, expect, it } from "vitest";

import { computeGameStats } from "@/lib/results/game-stats";
import { RESULTS_GAMES } from "@/lib/results/games";

const ANCHOR = { day: 1, month: 0, year: 2026 };

describe("stats page, as the originals' platform/stats.js computeStats", () => {
  it("counts days, rate, streaks, times and scores", () => {
    const spec = RESULTS_GAMES.get("krugozor");
    if (spec === undefined) {
      throw new Error("krugozor");
    }
    const records = new Map([
      [3, { elapsedMs: 60_000, finished: true, live: true, result: { orbs: 9 }, started: true }],
      [4, { elapsedMs: 120_000, finished: true, live: true, result: { orbs: 6 }, started: true }],
      [5, { started: true }],
      [6, { finished: false }],
    ]);
    const stats = computeGameStats(records, spec, ANCHOR, 5);
    expect(stats.started).toBe(3);
    expect(stats.finished).toBe(2);
    expect(stats.finishRate).toBeCloseTo(2 / 3);
    expect(stats.currentStreak).toBe(2);
    expect(stats.maxStreak).toBe(2);
    expect(stats.avgMs).toBe(90_000);
    expect(stats.bestMs).toBe(60_000);
    expect(stats.avgScore).toBe(7.5);
    expect(stats.bestScore).toBe(9);
    expect(stats.days.map((day) => day.idx)).toEqual([3, 4]);
  });

  it("has no score tiles when no day has a score", () => {
    const spec = RESULTS_GAMES.get("train-tracks");
    if (spec === undefined) {
      throw new Error("train-tracks");
    }
    const stats = computeGameStats(new Map(), spec, ANCHOR, 5);
    expect(stats).toMatchObject({ avgMs: 0, avgScore: null, bestScore: null, finishRate: 0, started: 0 });
  });
});
