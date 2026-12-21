import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { archiveProgress } from "@/components/games/krillioner/KrillionerArchive";
import {
  dateKeyOf,
  KRILLIONER_DATE,
  KRILLIONER_DAY,
  KRILLIONER_ID,
  krillionerDaySchema,
  legacyStateKey,
  newModeState,
  shareText,
  shownDay,
  stateKey,
  tableResultOf,
} from "@/lib/games/krillioner";
import type { ModeState } from "@/lib/games/krillioner";

describe("krillioner days and the archive", () => {
  it("dates day 0 as 2026-12-20 and the newest day as KRILLIONER_DATE", () => {
    expect(dateKeyOf(0)).toBe("2026-12-20");
    expect(dateKeyOf(12)).toBe("2027-01-01");
    expect(dateKeyOf(KRILLIONER_DAY)).toBe(KRILLIONER_DATE);
  });

  it("keeps a requested day between day 0 and the newest day", () => {
    expect(shownDay()).toBe(KRILLIONER_DAY);
    expect(shownDay(0)).toBe(0);
    expect(shownDay(KRILLIONER_DAY + 5)).toBe(KRILLIONER_DAY);
  });

  it("saves each day under its own date; only day 0 reads the old key", () => {
    expect(stateKey("rare", 0)).toBe("krillioner_2026-12-20_rare");
    expect(stateKey("common", 1)).toBe("krillioner_2026-12-21_common");
    expect(legacyStateKey("rare", 0)).toBe("krillioner_day1_rare");
    expect(legacyStateKey("rare", 1)).toBeNull();
  });

  it("marks archive plays in the table and names the day in the share text", () => {
    expect(tableResultOf("rare", [{ rub: 100 }], true).archive).toBe(true);
    expect(
      shareText("L", [{ bank: 100, mode: "rare", steps: [1] }], "ru", 0).startsWith("L #0 "),
    ).toBe(true);
  });

  it("colours a day finished only when both modes are", () => {
    const raw: unknown = JSON.parse(readFileSync("public/games/krillioner/day0.json", "utf8"));
    const day = krillionerDaySchema.parse(raw);
    const done: ModeState = { ...newModeState(), qi: Math.max(day.rare.length, day.common.length) };
    const progress = archiveProgress(
      [
        { common: null, rare: null },
        { common: null, rare: done },
        { common: done, rare: done },
      ],
      [day, day, day],
    );
    const days = progress.days[KRILLIONER_ID] ?? {};
    expect(days["0"]).toBeUndefined();
    expect(days["1"]?.finished).toBe(false);
    expect(days["2"]?.finished).toBe(true);
  });
});
