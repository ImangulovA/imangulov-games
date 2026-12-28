import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";
import type { z } from "zod";

import { akariDaySchema, EMPTY_AKARI } from "@/lib/games/akari";
import {
  helpPenaltyMs,
  helpResult,
  keepHelp,
  NO_HELP,
  penaltySeconds,
  sameState,
  withCheck,
  withOpened,
} from "@/lib/games/board-help";
import type { HelpRules, HelpState } from "@/lib/games/board-help";
import { akariHints, kakuroHints, nurikabeHints, starHints, troixHints } from "@/lib/games/board-hints";
import { isKakuroSolved, kakuroDaySchema, newKakuroState } from "@/lib/games/kakuro";
import { EMPTY_NURIKABE, nurikabeDaySchema } from "@/lib/games/nurikabe";
import { newStarState, starDaySchema } from "@/lib/games/star-battle";
import { newTroixState, troixDaySchema } from "@/lib/games/troix";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games");

function dayOne<T>(game: string, schema: z.ZodType<T>): T {
  return schema.parse(JSON.parse(readFileSync(path.join(FOLDER, game, "day1.json"), "utf8")));
}

function allKeys(rows: number, cols: number): Array<string> {
  return Array.from({ length: rows * cols }, (_, index) => `${String(Math.floor(index / cols))},${String(index % cols)}`);
}

/**
 * Opens every cell that takes a hint, as the player would one by one.
 *
 * @param rules - The game's hint rules.
 * @param start - The untouched board.
 * @param keys - Every cell of the board.
 * @param settle - The board's own last step, if any.
 * @returns The board with every cell opened.
 */
function openAll<State extends HelpState>(
  rules: HelpRules<State>,
  start: State,
  keys: ReadonlyArray<string>,
  settle: (state: State) => State = (state) => state,
): State {
  let state = start;
  for (const key of keys) {
    state = settle(rules.open(state, key) ?? state);
  }
  return state;
}

describe("board hints", () => {
  it("cost 1 minute a check and 3 minutes an opened cell", () => {
    // 2 checks and 3 opened cells: 2 * 60 + 3 * 180 = 660 s.
    expect(penaltySeconds(2, 3)).toBe(660);
    const help = withOpened(withCheck(withCheck(NO_HELP)), "0,1");
    expect(help).toEqual({ checks: 2, opened: ["0,1"] });
    expect(withOpened(help, "0,1")).toBe(help);
    expect(helpPenaltyMs(help)).toBe(300_000);
    expect(helpResult(help)).toEqual({ checks: 2, opens: 1 });
    expect(helpResult(NO_HELP)).toEqual({});
  });

  it("solve every board when every cell is opened, and find no mistakes on an empty one", () => {
    const akari = dayOne("akari", akariDaySchema);
    const nurikabe = dayOne("nurikabe", nurikabeDaySchema);
    const kakuro = dayOne("kakuro", kakuroDaySchema);
    const star = dayOne("star-battle", starDaySchema);
    const troix = dayOne("troix", troixDaySchema);
    const kakuroDone = (state: ReturnType<typeof newKakuroState>): ReturnType<typeof newKakuroState> => ({
      ...state,
      done: isKakuroSolved(kakuro.cells, state.vals),
    });

    expect(openAll(akariHints(akari), EMPTY_AKARI, allKeys(akari.rows, akari.cols)).done).toBe(true);
    expect(openAll(nurikabeHints(nurikabe), EMPTY_NURIKABE, allKeys(nurikabe.rows, nurikabe.cols)).done).toBe(true);
    expect(
      openAll(kakuroHints(kakuro), newKakuroState(kakuro), allKeys(kakuro.rows, kakuro.cols), kakuroDone).done,
    ).toBe(true);
    expect(openAll(starHints(star), newStarState(star), allKeys(star.size, star.size)).done).toBe(true);
    expect(openAll(troixHints(troix), newTroixState(troix), allKeys(troix.size, troix.size)).done).toBe(true);

    expect(akariHints(akari).wrong(EMPTY_AKARI)).toEqual([]);
    expect(nurikabeHints(nurikabe).wrong(EMPTY_NURIKABE)).toEqual([]);
    expect(kakuroHints(kakuro).wrong(newKakuroState(kakuro))).toEqual([]);
    expect(starHints(star).wrong(newStarState(star))).toEqual([]);
    expect(troixHints(troix).wrong(newTroixState(troix))).toEqual([]);
  });

  it("find a wrong mark and refuse to open a clue", () => {
    const akari = dayOne("akari", akariDaySchema);
    const rules = akariHints(akari);
    const keys = allKeys(akari.rows, akari.cols);
    const cell = keys.find((key) => rules.open(EMPTY_AKARI, key) !== null) ?? "";
    const black = keys.find((key) => rules.open(EMPTY_AKARI, key) === null);
    const opened = rules.open(EMPTY_AKARI, cell);
    expect(black).toBeDefined();
    expect(opened).not.toBeNull();
    if (opened === null) {
      return;
    }
    // The opened cell's mark is the answer's, so flipping it to the other mark is a mistake.
    const flipped =
      rules.mark(opened, cell) === "bulb"
        ? { ...opened, bulbs: [], dots: [cell] }
        : { ...opened, bulbs: [cell], dots: [] };
    expect(rules.wrong(opened)).toEqual([]);
    expect(rules.wrong(flipped)).toEqual([cell]);
  });

  it("keep opened cells and the hints through any move", () => {
    const akari = dayOne("akari", akariDaySchema);
    const rules = akariHints(akari);
    const key = allKeys(akari.rows, akari.cols).find((each) => rules.open(EMPTY_AKARI, each) !== null) ?? "";
    const help = withOpened(withCheck(NO_HELP), key);
    const kept = keepHelp(rules, help, EMPTY_AKARI);
    expect(kept.help).toEqual(help);
    expect(rules.mark(kept, key)).not.toBe("empty");
    // A reset brings the board back to empty, but the opened cell and the hints stay.
    expect(sameState(keepHelp(rules, help, EMPTY_AKARI), kept)).toBe(true);
    expect(keepHelp(rules, NO_HELP, EMPTY_AKARI)).toBe(EMPTY_AKARI);
  });
});
