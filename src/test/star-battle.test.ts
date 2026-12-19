import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  checkStars,
  cycledMark,
  dottedMark,
  isStarSolved,
  markAt,
  markStar,
  newStarState,
  solutionMarks,
  starDaySchema,
  starStateSchema,
  withMark,
} from "@/lib/games/star-battle";
import type { StarDay } from "@/lib/games/star-battle";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games/star-battle");
const DAYS = readdirSync(FOLDER)
  .filter((name) => /^day\d+\.json$/u.test(name))
  .map((name) => starDaySchema.parse(JSON.parse(readFileSync(path.join(FOLDER, name), "utf8"))));

// The first lesson board of the sandbox onboarding.json: one star per line.
const SMALL = { regions: ["AAAB", "CAAB", "CAAB", "CDAB"], stars: 1 };

function dayOne(): StarDay {
  const day = DAYS.find((entry) => entry.day === 1);
  if (day === undefined) {
    throw new Error("day 1 is missing");
  }
  return day;
}

describe("Star Battle rules, as the sandbox prototype", () => {
  it("has all 183 days of the schedule, 2 stars per line, sizes 8 to 10", () => {
    expect(DAYS.map((day) => day.day).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 183 }, (_, index) => index + 1),
    );
    for (const day of DAYS) {
      expect(day.stars).toBe(2);
      expect([8, 9, 10]).toContain(day.size);
      expect(day.id).toBe(`star-battle-day-${String(day.day).padStart(3, "0")}`);
    }
  });

  it("accepts every day's solution by the rules", () => {
    for (const day of DAYS) {
      expect(isStarSolved(day, solutionMarks(day)), day.id).toBe(true);
    }
  });

  it("rejects wrong grids", () => {
    const day = dayOne();
    const marks = solutionMarks(day);
    expect(isStarSolved(day, newStarState(day).marks)).toBe(false);
    // One star moved one cell to the side: the row still has two, a column and the neighbours do not.
    const first = marks[0] ?? "";
    const col = first.indexOf("*");
    const moved = withMark(withMark(marks, [0, col], "empty"), [0, col === 0 ? 1 : col - 1], "star");
    expect(isStarSolved(day, moved)).toBe(false);
    // A missing star.
    expect(isStarSolved(day, withMark(marks, [0, col], "dot"))).toBe(false);
  });

  it("ignores dots when judging a solved board", () => {
    const day = dayOne();
    const marks = solutionMarks(day).map((line) => line.replaceAll(".", "x"));
    expect(isStarSolved(day, marks)).toBe(true);
  });

  it("paints touching stars and crowded lines red, like Board.conflicts", () => {
    const touching = withMark(withMark(newStarState({ size: 4 }).marks, [0, 0], "star"), [1, 1], "star");
    expect([...checkStars(SMALL, touching).bad].toSorted()).toEqual(["0,0", "1,1"]);
    const crowded = withMark(withMark(newStarState({ size: 4 }).marks, [0, 0], "star"), [0, 2], "star");
    expect([...checkStars(SMALL, crowded).bad].toSorted()).toEqual(["0,0", "0,2"]);
    const fine = withMark(withMark(newStarState({ size: 4 }).marks, [0, 0], "star"), [1, 3], "star");
    const check = checkStars(SMALL, fine);
    expect(check.bad.size).toBe(0);
    expect(check.rows).toEqual([1, 1, 0, 0]);
    expect(check.cols).toEqual([1, 0, 0, 1]);
    expect(check.regions).toEqual([1, 1, 0, 0]);
  });

  it("cycles a tap through nothing, star, dot; a right click toggles the dot", () => {
    expect(cycledMark("empty")).toBe("star");
    expect(cycledMark("star")).toBe("dot");
    expect(cycledMark("dot")).toBe("empty");
    expect(dottedMark("empty")).toBe("dot");
    expect(dottedMark("star")).toBe("dot");
    expect(dottedMark("dot")).toBe("empty");
  });

  it("marks nothing by itself and finishes the day on the last star", () => {
    const day = dayOne();
    let state = newStarState(day);
    const stars = solutionMarks(day).flatMap((line, row) =>
      line.split("").flatMap((char, col) => (char === "*" ? [[row, col] as const] : [])),
    );
    for (const cell of stars) {
      expect(state.done).toBe(false);
      state = markStar(state, day, cell, "star");
    }
    expect(state.done).toBe(true);
    expect(state.marks.join("").replaceAll(/[*.]/gu, "")).toBe("");
    expect(starStateSchema.parse(state)).toEqual(state);
    expect(markStar(state, day, [0, 0], "dot")).toBe(state);
  });

  it("reads lesson boards written with underscores", () => {
    expect(markAt(["_*x"], 0, 0)).toBe("empty");
    expect(markAt(["_*x"], 0, 1)).toBe("star");
    expect(markAt(["_*x"], 0, 2)).toBe("dot");
  });
});
