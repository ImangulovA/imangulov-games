import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  cycleTroixCell,
  doneLines,
  isTroixSolved,
  newTroixState,
  nextMark,
  setTroixCell,
  troixConflicts,
  troixDaySchema,
  troixStateFor,
} from "@/lib/games/troix";
import type { TroixDay } from "@/lib/games/troix";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games/troix");

function loadDays(): Array<TroixDay> {
  return readdirSync(FOLDER)
    .filter((name) => /^day\d+\.json$/u.test(name))
    .map((name) => troixDaySchema.parse(JSON.parse(readFileSync(path.join(FOLDER, name), "utf8"))));
}

const DAYS = loadDays();
const DAY_ONE = DAYS.find((day) => day.day === 1);

function dayOne(): TroixDay {
  if (DAY_ONE === undefined) {
    throw new Error("day 1 is missing");
  }
  return DAY_ONE;
}

describe("troix days", () => {
  it("has the 183 days of the schedule, each keeping its id", () => {
    expect(DAYS).toHaveLength(183);
    expect(DAYS.map((day) => day.day).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: 183 }, (_, index) => index + 1),
    );
    for (const day of DAYS) {
      expect(day.id).toBe(`troix-day-${String(day.day).padStart(3, "0")}`);
    }
  });

  it("accepts the solution of every day by the rules", () => {
    for (const day of DAYS) {
      expect(isTroixSolved(day, day.solution), day.id).toBe(true);
    }
  });

  it("does not accept a wrong grid", () => {
    const day = dayOne();
    // Swap two cells of the first row: the counts stay, a column breaks.
    const [first = "", ...rest] = day.solution;
    const swapped = `${first[1] ?? ""}${first[0] ?? ""}${first.slice(2)}`;
    expect(isTroixSolved(day, [swapped, ...rest])).toBe(false);
    expect(isTroixSolved(day, day.grid)).toBe(false);
  });

  it("does not accept a valid grid that changes a given symbol", () => {
    const day: TroixDay = { ...dayOne(), grid: ["O.....", ...dayOne().grid.slice(1)] };
    expect(isTroixSolved(day, dayOne().solution)).toBe(false);
  });
});

describe("troix rules", () => {
  it("marks three equal symbols in a row", () => {
    expect([...troixConflicts(["XXX..."])].toSorted()).toEqual(["0,0", "0,1", "0,2"]);
    expect(troixConflicts(["XX.OO."]).size).toBe(0);
  });

  it("marks every copy of a symbol over its third of a line", () => {
    expect([...troixConflicts(["X.X.X."])].toSorted()).toEqual(["0,0", "0,2", "0,4"]);
    expect(troixConflicts(["X.X..."]).size).toBe(0);
  });

  it("checks columns too", () => {
    expect(troixConflicts(["O", "O", "O"]).size).toBe(3);
  });

  it("counts finished lines", () => {
    const day = dayOne();
    expect(doneLines(day.solution)).toBe(12);
    expect(doneLines(day.grid)).toBe(0);
  });
});

describe("troix moves", () => {
  it("cycles X, O, I, empty and back", () => {
    expect(nextMark(".", false)).toBe("X");
    expect(nextMark("X", false)).toBe("O");
    expect(nextMark("I", false)).toBe(".");
    expect(nextMark(".", true)).toBe("I");
    expect(nextMark("X", true)).toBe(".");
  });

  it("never changes a given cell", () => {
    const day = dayOne();
    const state = newTroixState(day);
    // Day 1 prints I in row 1, column 4.
    expect(cycleTroixCell(state, day, [0, 3], false)).toBe(state);
    const next = cycleTroixCell(state, day, [0, 0], false);
    expect(next.grid[0]).toBe("X..I.I");
  });

  it("finishes the day when the last cell is right", () => {
    const day = dayOne();
    let state = newTroixState(day);
    day.solution.forEach((row, r) => {
      row.split("").forEach((value, c) => {
        if (value === "X" || value === "O" || value === "I") {
          state = setTroixCell(state, day, [r, c, value]);
        }
      });
    });
    expect(state.done).toBe(true);
    expect(setTroixCell(state, day, [0, 0, "."])).toBe(state);
  });

  it("starts over when a saved grid does not fit the day", () => {
    const day = dayOne();
    expect(troixStateFor(day, { done: false, grid: ["..."] })).toEqual(newTroixState(day));
    const saved = { done: false, grid: ["X..I.I", ...day.grid.slice(1)] };
    expect(troixStateFor(day, saved)).toEqual(saved);
  });
});
