import { describe, expect, it } from "vitest";

import { LEGACY_ADAPTERS } from "@/lib/legacy";
import {
  akariLegacy,
  boardLegacyResult,
  kakuroLegacy,
  nurikabeLegacy,
  starBattleLegacy,
} from "@/lib/legacy/logic-boards";
import { dayPenaltyMs, dayResultOf, RESULTS_GAMES } from "@/lib/results/games";
import type { LegacyRecord } from "@/lib/legacy/storage";

const AKARI = { bulbs: ["0:1"], done: true, dots: ["1:1"] };

describe("logic board records", () => {
  it("are registered for every board with a results table", () => {
    for (const game of ["akari", "kakuro", "nurikabe", "star-battle", "troix"]) {
      expect(LEGACY_ADAPTERS.find((each) => each.game === game)?.legacyId).toBe(RESULTS_GAMES.get(game)?.legacyId);
    }
  });

  it("keep the state as is and the result only when finished", () => {
    const result = boardLegacyResult({ cols: 7, difficulty: "easy", rows: 7 });
    expect(result).toEqual({ size: "7×7", tier: "easy", won: true });
    expect(akariLegacy.toLegacy(AKARI, true, result)).toEqual({ result, state: AKARI });
    expect(akariLegacy.toLegacy({ ...AKARI, done: false }, false, null)?.result).toBeNull();
    expect(akariLegacy.toLegacy({ bulbs: 1 }, false, null)).toBeNull();
    expect(boardLegacyResult({ difficulty: "hard", size: 8 })).toEqual({ size: "8×8", tier: "hard", won: true });
  });

  it("read a record back", () => {
    const record: LegacyRecord = { finished: true, result: null, state: { ...AKARI, done: false } };
    expect(akariLegacy.toEntry(record)).toEqual({ finished: true, state: AKARI, summary: "✓" });
    expect(kakuroLegacy.toEntry({ state: { done: false, marks: [[""]], vals: [[0]] } })?.finished).toBe(false);
    expect(nurikabeLegacy.toEntry({ state: { black: [], done: false, dot: [] } })?.summary).toBe("");
    expect(starBattleLegacy.toEntry({ state: { marks: "x" } })).toBeNull();
  });

  it("make a solved row ranked by time plus hints", () => {
    const spec = RESULTS_GAMES.get("star-battle");
    expect(spec).toBeDefined();
    if (spec === undefined) {
      return;
    }
    const record: LegacyRecord = {
      elapsedMs: 91_000,
      finished: true,
      live: true,
      result: { ms: 91_000, size: "6×6", tier: "easy", won: true },
      state: { done: true, marks: ["*....."] },
    };
    expect(dayResultOf(spec, record)).toEqual({
      archive: false,
      cols: { Подсказки: "0" },
      ms: 91_000,
      outcome: "solved",
      score: -91,
    });
    expect(dayPenaltyMs(spec, record)).toBe(0);
    // 1 check (60 s) and 2 opened cells (2 * 180 s): 91 + 60 + 360 = 511 s.
    const hinted: LegacyRecord = {
      ...record,
      result: { checks: 1, ms: 91_000, opens: 2, size: "6×6", tier: "easy", won: true },
    };
    expect(dayResultOf(spec, hinted)).toMatchObject({ cols: { Подсказки: "1+2" }, score: -511 });
    expect(dayPenaltyMs(spec, hinted)).toBe(420_000);
    expect(spec.formatScore(-511)).toBe("8:31");
  });

  it("put the hints taken into the result of a solved day", () => {
    expect(boardLegacyResult({ difficulty: "easy", size: 6 }, { checks: 2, opened: ["0,1"] })).toEqual({
      checks: 2,
      opens: 1,
      size: "6×6",
      tier: "easy",
      won: true,
    });
    expect(boardLegacyResult({ difficulty: "easy", size: 6 }, { checks: 0, opened: [] })).toEqual({
      size: "6×6",
      tier: "easy",
      won: true,
    });
  });
});
