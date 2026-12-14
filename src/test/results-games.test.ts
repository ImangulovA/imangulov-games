import { describe, expect, it } from "vitest";

import { dayResultOf, RESULTS_GAMES, tableColsOf } from "@/lib/results/games";

function spec(game: string) {
  const found = RESULTS_GAMES.get(game);
  if (found === undefined) {
    throw new Error(game);
  }
  return found;
}

describe("results of the seven games, as each original GAME.scoreOf / resultCols / outcomeOf", () => {
  it("scores each game by its original rule", () => {
    expect(spec("akrosstih").scoreOf({ ms: 61_400, reveals: { letters: 2, words: 1 } })).toBe(
      -(61 + 60 + 90),
    );
    expect(
      spec("akrosstih").scoreOf({ hints: 3, ms: 61_400, reveals: { letters: 3, words: 0 } }),
    ).toBe(-(61 + 3 * 60));
    expect(spec("akrosstih").scoreOf({ gaveUp: true, ms: 5000 })).toBeNull();
    expect(spec("battleships").scoreOf({ hintsUsed: [1, 3], won: true })).toBe(40);
    expect(spec("battleships").scoreOf({ won: false })).toBeNull();
    expect(spec("kuda-letim").scoreOf({ flights: 7, won: true })).toBe(-7);
    expect(spec("kuda-letim").scoreOf({ flights: 15, won: false })).toBeNull();
    expect(spec("krugozor").scoreOf({ orbs: 9 })).toBe(9);
    expect(spec("anagramma").scoreOf({ score: 12.5 })).toBe(12.5);
    expect(spec("train-tracks").scoreOf({ won: true })).toBeNull();
  });

  it("builds the extra columns and the outcome", () => {
    expect(spec("akrosstih").colsOf({ reveals: { letters: 2, words: 1 } })).toEqual({
      Подсказки: "3",
    });
    expect(spec("akrosstih").colsOf({ hints: 4, order: [1, 0] })).toEqual({
      Подсказки: "4",
      Порядок: "1,0",
    });
    expect(spec("krugozor").colsOf({ per: [3, 2, 0, 1] })).toEqual({ Викторины: "3·2·0·1" });
    expect(spec("krugozor").colsOf({ correct: 31, hearts: 7, per: [3, 2, 0, 1] })).toEqual({
      Верно: "31",
      Викторины: "3·2·0·1",
      Сердца: "7",
    });
    expect(spec("anagram-daily").colsOf({ marks: "" })).toBeNull();
    expect(spec("anagram-daily").colsOf({ marks: "⭐" })).toEqual({ Hints: "⭐" });
    expect(spec("krugozor").outcomeOf({ won: false })).toBe("solved");
    expect(spec("kuda-letim").outcomeOf({ won: false })).toBe("gave_up");
    expect(spec("akrosstih").formatScore(-211)).toBe("3:31");
  });

  it("builds the posted day from the original record", () => {
    const record = {
      elapsedMs: 42_000,
      finished: true,
      live: false,
      result: { flights: 5, hints: 1, won: true },
    };
    expect(dayResultOf(spec("kuda-letim"), record)).toEqual({
      archive: true,
      cols: { Подсказки: "1" },
      ms: 42_000,
      outcome: "solved",
      score: -5,
    });
    expect(dayResultOf(spec("kuda-letim"), { finished: false })).toBeNull();
  });

  it("shows the hints column of the acrostic table, old «letters+words» values as one number", () => {
    const rows = [
      { cols: { Подсказки: "0+0", Порядок: "0,1" } },
      { cols: null },
      { cols: { Подсказки: "2" } },
    ];
    expect(tableColsOf(spec("akrosstih"), rows)).toEqual(["Подсказки"]);
    expect(spec("akrosstih").formatCol?.("Подсказки", "1+2")).toBe("3");
    expect(spec("akrosstih").formatCol?.("Подсказки", "4")).toBe("4");
    expect(tableColsOf(spec("kuda-letim"), [{ cols: { Подсказки: "2" } }])).toEqual(["Подсказки"]);
    expect(tableColsOf(spec("battleships"), [{ cols: { Hints: "2" } }])).toEqual([]);
    expect(spec("battleships").scoreLabel).toBeNull();
    expect(tableColsOf(spec("krugozor"), [{ cols: { Викторины: "3·2" } }, { cols: {} }])).toEqual([
      "Викторины",
    ]);
  });
});
