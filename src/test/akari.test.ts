import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  akariDaySchema,
  akariView,
  cycleAkari,
  EMPTY_AKARI,
  isAkariSolved,
  solutionBulbs,
  toggleAkariDot,
} from "@/lib/games/akari";
import type { AkariDay } from "@/lib/games/akari";
import { dayRangeOf } from "@/lib/games/day-ranges";
import { lessonOf } from "@/lib/games/lessons";
import { AKARI_ANCHOR } from "@/lib/hub/games";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games/akari");

function days(): Array<AkariDay> {
  return readdirSync(FOLDER)
    .filter((name) => /^day\d+\.json$/u.test(name))
    .map((name) => akariDaySchema.parse(JSON.parse(readFileSync(path.join(FOLDER, name), "utf8"))));
}

describe("Akari days", () => {
  it("has the 183 days of the sandbox schedule, each with its own id", () => {
    const all = days();
    expect(all).toHaveLength(183);
    expect(new Set(all.map((day) => day.id)).size).toBe(183);
    expect(dayRangeOf("akari")).toEqual({ first: 1, last: 183 });
    expect(AKARI_ANCHOR).toEqual({ day: 19, month: 11, year: 2026 });
  });

  it("accepts every day's solution by the rules", () => {
    for (const day of days()) {
      expect(day.grid).toHaveLength(day.rows);
      expect(isAkariSolved(day.grid, solutionBulbs(day.solution)), day.id).toBe(true);
    }
  });

  it("rejects a solution with a bulb missing or one bulb too many", () => {
    for (const day of days().slice(0, 20)) {
      const bulbs = solutionBulbs(day.solution);
      expect(isAkariSolved(day.grid, bulbs.slice(1))).toBe(false);
      const white = Array.from({ length: day.rows * day.cols }, (_, index) => {
        const row = Math.floor(index / day.cols);
        const col = index % day.cols;
        return day.grid[row]?.[col] === "." ? `${String(row)},${String(col)}` : "";
      }).filter((key) => key !== "");
      const extra = white.find((key) => !bulbs.includes(key));
      expect(extra).toBeDefined();
      expect(isAkariSolved(day.grid, [...bulbs, extra ?? ""])).toBe(false);
    }
  });
});

describe("Akari lesson", () => {
  it("ends every step on a board solved by the rules", () => {
    for (const lang of ["ru", "en"] as const) {
      const [goal, ...steps] = lessonOf("akari", lang)?.steps ?? [];
      expect(goal?.task.kind).toBe("goal");
      for (const step of steps) {
        const { task } = step;
        expect(task.kind).toBe("akari");
        if (task.kind === "akari") {
          const bulbs = task.moves.flatMap((move) =>
            move.mark === "bulb" ? [`${String(move.row)},${String(move.col)}`] : [],
          );
          expect(isAkariSolved(task.grid, bulbs), step.prompt).toBe(true);
        }
      }
    }
  });
});

describe("Akari rules, as analyze() in the sandbox", () => {
  const grid = ["0..", "...", "..2"];

  it("lights rows and columns up to a black cell and flags bulbs that see each other", () => {
    const view = akariView(["...", ".#.", "..."], ["0,0", "0,2"], []);
    expect(view.conflict).toEqual(new Set(["0,0", "0,2"]));
    expect(view.lit.has("2,0")).toBe(true);
    expect(view.lit.has("2,2")).toBe(true);
    expect(view.lit.has("2,1")).toBe(false);
  });

  it("puts dots around a zero and a reached number, derived, never stored", () => {
    const start = akariView(grid, [], []);
    expect(start.auto).toEqual(new Set(["0,1", "1,0"]));
    let state = cycleAkari(EMPTY_AKARI, grid, "1,2");
    state = cycleAkari(state, grid, "2,1");
    expect(state.done).toBe(true);
    expect(state.dots).toEqual([]);
    expect(akariView(grid, state.bulbs, state.dots).clues.get("2,2")?.status).toBe("full");
    const back = cycleAkari(cycleAkari(state, grid, "2,1"), grid, "2,1");
    expect(back.bulbs).toEqual(["1,2"]);
    expect(back.done).toBe(false);
  });

  it("cycles empty, bulb, dot, empty; right click toggles a dot; black cells stay", () => {
    const bulb = cycleAkari(EMPTY_AKARI, grid, "1,1");
    expect(bulb.bulbs).toEqual(["1,1"]);
    const dot = cycleAkari(bulb, grid, "1,1");
    expect(dot).toMatchObject({ bulbs: [], dots: ["1,1"] });
    expect(cycleAkari(dot, grid, "1,1")).toMatchObject({ bulbs: [], dots: [] });
    expect(toggleAkariDot(bulb, grid, "1,1")).toMatchObject({ bulbs: [], dots: ["1,1"] });
    expect(toggleAkariDot(dot, grid, "1,1")).toMatchObject({ bulbs: [], dots: [] });
    expect(cycleAkari(EMPTY_AKARI, grid, "0,0")).toBe(EMPTY_AKARI);
  });

  it("marks a number bad when too many bulbs stand next to it or too few free cells are left", () => {
    expect(akariView(grid, ["1,2", "2,1", "0,1"], []).clues.get("0,0")?.status).toBe("bad");
    expect(akariView(grid, [], ["1,2"]).clues.get("2,2")?.status).toBe("bad");
    expect(akariView(grid, ["1,2"], []).clues.get("2,2")?.status).toBe("open");
  });
});
