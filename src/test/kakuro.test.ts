import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import ranges from "@/lib/games/day-ranges.json";
import {
  enterDigit,
  eraseCell,
  firstWhite,
  fitsDay,
  isKakuroSolved,
  kakuroConflicts,
  kakuroDaySchema,
  kakuroLessonEnter,
  kakuroLessonStart,
  kakuroRuns,
  kakuroStatus,
  newKakuroState,
  nextWhite,
  toggleMark,
} from "@/lib/games/kakuro";
import type { KakuroCells, KakuroDay } from "@/lib/games/kakuro";
import { KAKURO_LESSON, KAKURO_LESSON_EN } from "@/lib/games/kakuro-lesson";
import type { KakuroTask } from "@/lib/tutorial";

const FOLDER = join(process.cwd(), "public", "games", "kakuro");

function readDay(file: string): KakuroDay {
  return kakuroDaySchema.parse(JSON.parse(readFileSync(join(FOLDER, file), "utf8")));
}

const DAYS = readdirSync(FOLDER)
  .filter((file) => file.endsWith(".json"))
  .map((file) => readDay(file));

const DAY_ONE = readDay("day1.json");

function solved(day: Readonly<KakuroDay>): Array<Array<number>> {
  return day.solution.map((line) => line.map((value) => value ?? 0));
}

function kakuroTasks(): Array<KakuroTask> {
  return [...KAKURO_LESSON.steps, ...KAKURO_LESSON_EN.steps].flatMap((step) =>
    step.task.kind === "kakuro" ? [step.task] : [],
  );
}

describe("kakuro days", () => {
  it("ships every day of its range", () => {
    expect(DAYS).toHaveLength(ranges.kakuro.last - ranges.kakuro.first + 1);
    expect(new Set(DAYS.map((day) => day.day)).size).toBe(DAYS.length);
  });

  it("accepts the solution of every scheduled day", () => {
    for (const day of DAYS) {
      expect(isKakuroSolved(day.cells, solved(day)), day.id).toBe(true);
    }
  });

  it("rejects a wrong grid on every scheduled day", () => {
    for (const day of DAYS) {
      const start = firstWhite(day.cells);
      expect(start).not.toBeNull();
      const [row, col] = start ?? [0, 0];
      const wrong = solved(day);
      const line = wrong[row] ?? [];
      line[col] = ((line[col] ?? 0) % 9) + 1;
      expect(isKakuroSolved(day.cells, wrong), day.id).toBe(false);
      expect(isKakuroSolved(day.cells, newKakuroState(day).vals), day.id).toBe(false);
    }
  });
});

describe("kakuro rules", () => {
  it("builds runs from each clue to the right and down", () => {
    const runs = kakuroRuns(DAY_ONE.cells);
    expect(runs).toContainEqual({
      cells: [
        [1, 3],
        [1, 4],
      ],
      sum: 3,
    });
    expect(runs).toContainEqual({
      cells: [
        [1, 3],
        [2, 3],
        [3, 3],
      ],
      sum: 6,
    });
    expect(runs).toHaveLength(8);
  });

  it("marks repeats inside a run and full runs with a wrong sum", () => {
    const vals = newKakuroState(DAY_ONE).vals;
    const line = vals[1] ?? [];
    line[3] = 1;
    line[4] = 1;
    expect(kakuroConflicts(DAY_ONE.cells, vals)).toEqual(new Set(["1,3", "1,4"]));
    line[3] = 3;
    line[4] = 1;
    expect(kakuroConflicts(DAY_ONE.cells, vals)).toEqual(new Set(["1,3", "1,4"]));
    line[3] = 2;
    expect(kakuroConflicts(DAY_ONE.cells, vals).size).toBe(0);
    expect(kakuroStatus(DAY_ONE.cells, vals)).toEqual({ bad: 0, good: 1 });
  });

  it("writes digits over marks and marks over digits", () => {
    let state = newKakuroState(DAY_ONE);
    state = toggleMark(DAY_ONE.cells, state, [1, 3, 2]);
    state = toggleMark(DAY_ONE.cells, state, [1, 3, 1]);
    expect(state.marks[1]?.[3]).toBe("12");
    state = toggleMark(DAY_ONE.cells, state, [1, 3, 2]);
    expect(state.marks[1]?.[3]).toBe("1");
    state = enterDigit(DAY_ONE.cells, state, [1, 3, 5]);
    expect(state.vals[1]?.[3]).toBe(5);
    expect(state.marks[1]?.[3]).toBe("");
    state = toggleMark(DAY_ONE.cells, state, [1, 3, 4]);
    expect(state.vals[1]?.[3]).toBe(0);
    state = enterDigit(DAY_ONE.cells, state, [1, 3, 5]);
    state = eraseCell(DAY_ONE.cells, state, [1, 3]);
    expect(state.vals[1]?.[3]).toBe(0);
    expect(enterDigit(DAY_ONE.cells, state, [0, 0, 5])).toBe(state);
    expect(enterDigit(DAY_ONE.cells, state, [1, 3, 0])).toBe(state);
  });

  it("moves to the next white cell and stops at the edge", () => {
    expect(firstWhite(DAY_ONE.cells)).toEqual([1, 3]);
    expect(nextWhite(DAY_ONE.cells, [1, 3], [0, 1])).toEqual([1, 4]);
    expect(nextWhite(DAY_ONE.cells, [1, 4], [0, 1])).toBeNull();
    expect(nextWhite(DAY_ONE.cells, [2, 2], [1, 0])).toEqual([3, 2]);
    expect(nextWhite(DAY_ONE.cells, [3, 1], [-1, 0])).toBeNull();
  });

  it("checks that a saved state fits the day", () => {
    expect(fitsDay(newKakuroState(DAY_ONE), DAY_ONE)).toBe(true);
    expect(fitsDay(newKakuroState({ cols: 7, rows: 7 }), DAY_ONE)).toBe(false);
  });
});

describe("kakuro lesson", () => {
  it("has kakuro boards in both languages", () => {
    // Every step but the first (the goal: rules and a solved board) is a board to fill.
    expect(kakuroTasks()).toHaveLength((KAKURO_LESSON.steps.length - 1) * 2);
  });

  it("ignores a wrong digit and fills each step to a solved board", () => {
    for (const task of kakuroTasks()) {
      let state = kakuroLessonStart(task);
      for (const target of task.targets) {
        const wrong = kakuroLessonEnter(task, state, (target.d % 9) + 1);
        expect(wrong.outcome).toBe("wrong");
        expect(wrong.state).toBe(state);
        const right = kakuroLessonEnter(task, state, target.d);
        expect(right.outcome).toBe("right");
        state = right.state;
      }
      expect(kakuroLessonEnter(task, state, 1).outcome).toBe("done");
      expect(state.probe).toEqual([]);
      expect(isKakuroSolved(task.cells, state.vals)).toBe(true);
    }
  });

  it("wipes a trial and brings its marks back", () => {
    const task = kakuroTasks().find((each) => each.targets.some((target) => target.reset === true));
    expect(task).toBeDefined();
    if (task === undefined) {
      return;
    }
    let state = kakuroLessonStart(task);
    for (const target of task.targets) {
      if (target.reset === true) {
        const probe = state.probe;
        expect(probe.length).toBeGreaterThan(0);
        state = kakuroLessonEnter(task, state, target.d).state;
        for (const key of probe) {
          const [row = 0, col = 0] = key.split(",").map(Number);
          if (row !== target.r || col !== target.c) {
            expect(state.vals[row]?.[col]).toBe(0);
            expect(state.marks[row]?.[col]).toBe(task.marks[key] ?? "");
          }
        }
        return;
      }
      state = kakuroLessonEnter(task, state, target.d).state;
    }
  });
});

const CELLS: KakuroCells = [
  [null, { down: 3, right: null }],
  [{ down: null, right: 3 }, 0],
];

describe("kakuro tiny grid", () => {
  it("rejects an empty cell and a digit out of range", () => {
    expect(
      isKakuroSolved(CELLS, [
        [0, 0],
        [0, 0],
      ]),
    ).toBe(false);
    expect(
      isKakuroSolved(CELLS, [
        [0, 0],
        [0, 3],
      ]),
    ).toBe(true);
    expect(
      isKakuroSolved(CELLS, [
        [0, 0],
        [0, 10],
      ]),
    ).toBe(false);
  });
});
