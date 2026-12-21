import { describe, expect, it } from "vitest";

import { LESSON_GAMES, lessonOf } from "@/lib/games/lessons";
import { HUB_GAMES } from "@/lib/hub/games";
import { PURGATORY_GAMES } from "@/lib/hub/purgatory";
import { EN_GAMES } from "@/lib/lang";
import { followsRules } from "@/lib/games/nurikabe";
import { checkStars } from "@/lib/games/star-battle";
import { cellKey } from "@/lib/games/train-tracks";
import {
  answerText,
  cellClues,
  checkTask,
  islandAnswer,
  islandChars,
  islandStart,
  islandTap,
  railDrag,
  railDragAdds,
  starsAnswer,
} from "@/lib/tutorial";
import type { Task, TaskInput } from "@/lib/tutorial";

function solution(task: Task): TaskInput {
  if (task.kind === "choice") {
    return { kind: "choice", picked: task.correct ?? 0 };
  }
  if (task.kind === "type") {
    return { kind: "type", text: task.answers[0] ?? "" };
  }
  if (task.kind === "cells") {
    return { kind: "cells", on: task.target };
  }
  if (task.kind === "symbol") {
    return { kind: "symbol", value: task.answer };
  }
  if (task.kind === "akari") {
    return { kind: "akari", moves: task.moves.length };
  }
  if (task.kind === "islands") {
    return { kind: "islands", marks: islandAnswer(task) };
  }
  if (task.kind === "stars") {
    return { kind: "stars", marks: starsAnswer(task) };
  }
  if (task.kind === "kakuro") {
    return { entered: task.targets.map((target) => target.d), kind: "kakuro" };
  }
  return { kind: "tiles", word: task.answer };
}

describe("интерактивное «Как играть»", () => {
  it("есть у каждой игры", () => {
    const built = PURGATORY_GAMES.filter((game) => game.route !== undefined);
    expect([...LESSON_GAMES].toSorted()).toEqual(
      [...HUB_GAMES, ...built].map((game) => game.id).toSorted(),
    );
  });

  it("у криллионера английский урок повторяет русский шаг в шаг", () => {
    const ru = lessonOf("krillioner")?.steps ?? [];
    const en = lessonOf("krillioner", "en")?.steps ?? [];
    expect(ru.length).toBe(4);
    const keysOf = (steps: typeof ru): Array<string> =>
      steps.map((step) =>
        step.task.kind === "choice"
          ? `${String(step.task.correct)}/${String(step.task.options.length)}`
          : step.task.kind,
      );
    expect(keysOf(en)).toEqual(keysOf(ru));
  });

  it("каждый шаг можно пройти, и он не засчитывает пустой ответ", () => {
    for (const game of LESSON_GAMES) {
      for (const step of lessonOf(game)?.steps ?? []) {
        expect(checkTask(step.task, solution(step.task))).toBe(true);
        expect(checkTask(step.task, { kind: "type", text: "" })).toBe(false);
        expect(checkTask(step.task, { kind: "choice", picked: -1 })).toBe(false);
      }
    }
  });

  it("английские уроки повторяют русские задания шаг в шаг", () => {
    for (const game of EN_GAMES) {
      const ru = lessonOf(game)?.steps ?? [];
      const en = lessonOf(game, "en")?.steps ?? [];
      expect(en.length).toBeGreaterThan(0);
      for (const step of en) {
        expect(checkTask(step.task, solution(step.task))).toBe(true);
      }
      if (game !== "anagram-daily") {
        expect(en.map((step) => step.task.kind)).toEqual(ru.map((step) => step.task.kind));
      }
    }
  });

  it("в уроке Troix засчитывает только нужный символ в пустой подсвеченной клетке", () => {
    for (const lang of ["ru", "en"]) {
      for (const step of lessonOf("troix", lang)?.steps ?? []) {
        const { task } = step;
        if (task.kind !== "symbol") {
          throw new Error("troix lessons use symbol tasks");
        }
        const [row, col] = task.target;
        expect(task.board[row]?.[col]).toBe(".");
        expect(["X", "O", "I"]).toContain(task.answer);
        for (const value of ["X", "O", "I", "."].filter((each) => each !== task.answer)) {
          expect(checkTask(task, { kind: "symbol", value })).toBe(false);
        }
        expect(answerText(task)).toBe(task.answer);
      }
    }
  });

  it("звёздная битва: шаг засчитан, когда стоят все нужные отметки, и только тогда", () => {
    for (const lang of ["ru", "en"]) {
      for (const step of lessonOf("star-battle", lang)?.steps ?? []) {
        const { task } = step;
        if (task.kind !== "stars") {
          throw new Error("every Star Battle step is a board");
        }
        expect(checkTask(task, { kind: "stars", marks: task.pre })).toBe(false);
        expect(checkTask(task, { kind: "stars", marks: starsAnswer(task) })).toBe(true);
        // The asked marks never break a rule.
        expect(checkStars(task, starsAnswer(task)).bad.size).toBe(0);
      }
    }
  });

  it("принимает ответ в любом регистре и с «ё»", () => {
    const task: Task = { answers: ["Орёл"], kind: "type", label: "Птица" };
    expect(checkTask(task, { kind: "type", text: "  ОРЕЛ " })).toBe(true);
    expect(checkTask(task, { kind: "type", text: "сокол" })).toBe(false);
  });

  it("на поле засчитывает только точное решение, в любом порядке", () => {
    const task: Task = { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] };
    expect(checkTask(task, { kind: "cells", on: [5, 3, 4] })).toBe(true);
    expect(checkTask(task, { kind: "cells", on: [3, 4] })).toBe(false);
    expect(checkTask(task, { kind: "cells", on: [3, 4, 5, 6] })).toBe(false);
    expect(cellClues(task)).toEqual({ cols: [1, 1, 1], rows: [0, 3, 0] });
  });

  it("буквы в задании-анаграмме дают загаданное слово", () => {
    for (const game of ["anagramma", "anagram-daily"]) {
      for (const step of lessonOf(game)?.steps ?? []) {
        if (step.task.kind === "tiles") {
          const bank = step.task.letters.map((letter) => letter.toLowerCase()).toSorted();
          expect(answerText(step.task).split("").toSorted()).toEqual(bank);
        }
      }
    }
  });

  it("рельсы в уроке прокладываются движением от клетки к соседней, как в игре", () => {
    const task: Task = {
      cols: 3,
      fixed: [0, 8],
      kind: "cells",
      rails: true,
      rows: 3,
      target: [0, 1, 2, 5, 8],
    };
    let on: ReadonlyArray<number> = task.fixed;
    // Two strokes: 0 to 2, then 2 to the fixed end 8.
    for (const [from, to] of [
      [0, 1],
      [1, 2],
      [2, 5],
      [5, 8],
    ] as const) {
      on = railDrag(task, on, [from, to, railDragAdds(task, on, to)]);
    }
    expect(checkTask(task, { kind: "cells", on })).toBe(true);
    // Retracing a drawn rail erases it; fixed cells stay.
    expect(railDragAdds(task, on, 2)).toBe(false);
    expect(railDrag(task, on, [5, 2, false])).not.toContain(5);
    expect(railDrag(task, on, [8, 5, false])).toContain(8);
    // Cells that only look adjacent across a row break are not neighbours.
    expect(railDrag(task, [2], [2, 3, true])).toEqual([2]);
  });

  it("острова в уроке Нурикаби решаются по правилам игры и засчитывают только стену и нужные точки", () => {
    for (const lang of ["ru", "en"]) {
      for (const step of lessonOf("nurikabe", lang)?.steps ?? []) {
        const { task } = step;
        if (task.kind === "islands") {
          const cols = task.solution[0]?.length ?? 0;
          const walls = islandChars(task.solution).flatMap((char, cell) =>
            char === "#" ? [cellKey(Math.floor(cell / cols), cell % cols)] : [],
          );
          expect(followsRules({ cols, grid: task.solution, rows: task.solution.length }, walls)).toBe(true);
          expect(checkTask(task, { kind: "islands", marks: islandStart(task) })).toBe(false);
        }
      }
    }
    const task: Task = { dots: [1], grid: ["2.#", "###", "1#1"], kind: "islands", solution: ["2.#", "###", "1#1"] };
    const start = islandStart(task);
    expect(checkTask(task, { kind: "islands", marks: start })).toBe(false);
    const black = islandTap(task, start, [1, false]);
    expect(black[1]).toBe("black");
    expect(checkTask(task, { kind: "islands", marks: black })).toBe(false);
    const dot = islandTap(task, black, [1, false]);
    expect(checkTask(task, { kind: "islands", marks: dot })).toBe(true);
    expect(islandTap(task, dot, [1, false])[1]).toBe("empty");
    expect(islandTap(task, start, [1, true])[1]).toBe("dot");
    // Numbers and given walls do not change.
    expect(islandTap(task, start, [0, false])).toBe(start);
    expect(islandTap(task, start, [2, true])).toBe(start);
  });
});
