import { describe, expect, it } from "vitest";

import { clueOrderOf } from "@/lib/results/clue-order";
import type { ResultRow } from "@/lib/results/client";
import { CLUE_ORDER_COL, RESULTS_GAMES } from "@/lib/results/games";

function row(order: string | null): ResultRow {
  return {
    anon: true,
    archive: false,
    cols: order === null ? null : { [CLUE_ORDER_COL]: order },
    me: false,
    ms: 1000,
    name: null,
    outcome: "solved",
    place: 1,
    score: 1,
    signedIn: false,
    tag: "x",
  };
}

describe("clueOrderOf", () => {
  it("finds the clue opened first and last on average", () => {
    const rows = [row("2,0,1"), row("2,1,0"), row("0,2,1"), row("2,0,1"), row("2,0,1")];
    // Positions: clue 0 = 1+2+0+1+1 = 5, clue 1 = 2+1+2+2+2 = 9, clue 2 = 0+0+1+0+0 = 1.
    expect(clueOrderOf(rows, 3)).toEqual({ first: 2, last: 1, players: 5 });
  });

  it("needs five players with a full, valid order", () => {
    const rows = [
      row("2,0,1"),
      row("2,0,1"),
      row("2,0,1"),
      row("2,0,1"),
      row("2,0"),
      row("2,2,1"),
      row(null),
    ];
    expect(clueOrderOf(rows, 3)).toBeNull();
  });
});

describe("acrostic results columns", () => {
  it("posts the clue order as a hidden column", () => {
    const spec = RESULTS_GAMES.get("akrosstih");
    expect(spec?.colsOf({ order: [2, 0, 1] })).toEqual({
      Подсказки: "0",
      [CLUE_ORDER_COL]: "2,0,1",
    });
    expect(spec?.hiddenCols).toContain(CLUE_ORDER_COL);
  });
});
