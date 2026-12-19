import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  cycleMark,
  EMPTY_NURIKABE,
  followsRules,
  markOf,
  nurikabeDaySchema,
  nurikabeView,
  setMark,
  solutionBlack,
} from "@/lib/games/nurikabe";
import type { NurikabeDay, NurikabeState } from "@/lib/games/nurikabe";
import { cellKey } from "@/lib/games/train-tracks";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games/nurikabe");

function readDay(name: string): NurikabeDay {
  return nurikabeDaySchema.parse(JSON.parse(readFileSync(path.join(FOLDER, name), "utf8")));
}

const DAYS = readdirSync(FOLDER)
  .filter((name) => /^day\d+\.json$/u.test(name))
  .map((name) => readDay(name));

// Day 1 of the schedule.
const DAY = readDay("day1.json");

function solve(day: NurikabeDay): NurikabeState {
  let state: NurikabeState = EMPTY_NURIKABE;
  for (const key of solutionBlack(day)) {
    state = setMark(state, day, key, "black");
  }
  return state;
}

describe("nurikabe days", () => {
  it("has all 183 days of the schedule, numbered as in it", () => {
    expect(DAYS).toHaveLength(183);
    expect(DAYS.map((day) => day.day).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 183 }, (_, index) => index + 1),
    );
    for (const day of DAYS) {
      expect(day.id).toBe(`nurikabe-day-${String(day.day).padStart(3, "0")}`);
    }
  });

  it("accepts the answer of every day as solved by the rules", () => {
    for (const day of DAYS) {
      expect(followsRules(day, solutionBlack(day)), day.id).toBe(true);
      expect(solve(day).done, day.id).toBe(true);
    }
  });

  it("does not accept a wrong grid", () => {
    const answer = solutionBlack(DAY);
    const [first] = answer;
    expect(first).toBeDefined();
    const missing = new Set([...answer].filter((key) => key !== first));
    expect(followsRules(DAY, missing)).toBe(false);
    expect(followsRules(DAY, [])).toBe(false);
    // Every open cell black: 2x2 squares and lost islands.
    const all = [];
    for (let row = 0; row < DAY.rows; row += 1) {
      for (let col = 0; col < DAY.cols; col += 1) {
        all.push(cellKey(row, col));
      }
    }
    expect(followsRules(DAY, all)).toBe(false);
  });
});

describe("nurikabe rules", () => {
  // 2 . #     A 2 with its island to the right and a wall.
  // # # #
  // 1 # 1
  const SMALL = { cols: 3, grid: ["2..", "...", "1.1"], rows: 3 };

  it("checks one island per number, the wall and the 2x2 rule", () => {
    expect(followsRules(SMALL, ["0,2", "1,0", "1,1", "1,2", "2,1"])).toBe(true);
    // The wall is split in two.
    expect(followsRules(SMALL, ["0,2", "1,0", "1,1", "2,1"])).toBe(false);
    // A number painted black.
    expect(followsRules(SMALL, ["0,0", "0,2", "1,0", "1,1", "1,2", "2,1"])).toBe(false);
  });

  it("rejects a black 2x2 square even when the islands fit", () => {
    const board = { cols: 3, grid: ["...", "...", "..3"], rows: 3 };
    expect(followsRules(board, ["0,0", "0,1", "0,2", "1,0", "1,1", "2,0"])).toBe(false);
  });

  it("cycles a cell black, dot, empty; the right button puts and clears a dot", () => {
    let state = cycleMark(EMPTY_NURIKABE, SMALL, "1,1", false);
    expect(markOf(state, "1,1")).toBe("black");
    state = cycleMark(state, SMALL, "1,1", false);
    expect(markOf(state, "1,1")).toBe("dot");
    state = cycleMark(state, SMALL, "1,1", false);
    expect(markOf(state, "1,1")).toBe("empty");
    state = cycleMark(state, SMALL, "1,1", true);
    expect(markOf(state, "1,1")).toBe("dot");
    state = cycleMark(state, SMALL, "1,1", true);
    expect(markOf(state, "1,1")).toBe("empty");
    const black = cycleMark(EMPTY_NURIKABE, SMALL, "1,1", false);
    expect(markOf(cycleMark(black, SMALL, "1,1", true), "1,1")).toBe("dot");
  });

  it("leaves numbers alone", () => {
    expect(cycleMark(EMPTY_NURIKABE, SMALL, "0,0", false)).toBe(EMPTY_NURIKABE);
  });

  it("frames black 2x2 squares and overgrown or joined islands, and counts finished islands", () => {
    const square = ["1,1", "1,2", "2,1", "2,2"].reduce<NurikabeState>(
      (state, key) => setMark(state, { cols: 3, grid: ["...", "...", "..."], rows: 3 }, key, "black"),
      EMPTY_NURIKABE,
    );
    expect([...nurikabeView({ cols: 3, grid: ["...", "...", "..."], rows: 3 }, square).conflicts].toSorted()).toEqual(
      ["1,1", "1,2", "2,1", "2,2"],
    );
    const joined = setMark(EMPTY_NURIKABE, SMALL, "1,0", "dot");
    expect(nurikabeView(SMALL, joined).conflicts).toEqual(new Set(["0,0", "1,0", "2,0"]));
    const island = setMark(EMPTY_NURIKABE, SMALL, "0,1", "dot");
    const view = nurikabeView(SMALL, island);
    expect(view.conflicts.size).toBe(0);
    // The 2 with its dot, and both 1s.
    expect(view.islands).toBe(3);
  });
});
