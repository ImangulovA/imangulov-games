import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { archiveProgress } from "@/components/games/krillioner/KrillionerArchive";
import {
  dateKeyOf,
  KRILLIONER_LAST_DAY,
  KRILLIONER_ID,
  krillionerDaySchema,
  krillionerToday,
  legacyStateKey,
  newModeState,
  shareText,
  shownDay,
  stateKey,
  tableResultOf,
} from "@/lib/games/krillioner";
import type { ModeState } from "@/lib/games/krillioner";

describe("krillioner days and the archive", () => {
  it("dates day 0 as 2026-12-20 and day 12 as 2027-01-01", () => {
    expect(dateKeyOf(0)).toBe("2026-12-20");
    expect(dateKeyOf(12)).toBe("2027-01-01");
  });

  it("switches days at the player's local midnight and stops at the newest built day", () => {
    expect(krillionerToday(new Date(2026, 11, 19, 12).getTime())).toBe(0);
    expect(krillionerToday(new Date(2026, 11, 21, 23, 59).getTime())).toBe(1);
    expect(krillionerToday(new Date(2026, 11, 22, 0, 1).getTime())).toBe(
      Math.min(2, KRILLIONER_LAST_DAY),
    );
    expect(krillionerToday(new Date(2027, 5, 1).getTime())).toBe(KRILLIONER_LAST_DAY);
  });

  it("has a day file for every day up to the newest built day", () => {
    for (let day = 0; day <= KRILLIONER_LAST_DAY; day += 1) {
      const raw: unknown = JSON.parse(
        readFileSync(`public/games/krillioner/day${String(day)}.json`, "utf8"),
      );
      expect(krillionerDaySchema.safeParse(raw).success).toBe(true);
    }
  });

  it("keeps a requested day between day 0 and today", () => {
    expect(shownDay(undefined, 2)).toBe(2);
    expect(shownDay(0, 2)).toBe(0);
    expect(shownDay(7, 2)).toBe(2);
  });

  it("opens days after today only up to the last day given (the site owner's)", () => {
    expect(shownDay(5, 2, 12)).toBe(5);
    expect(shownDay(20, 2, 12)).toBe(12);
    expect(shownDay(undefined, 2, 12)).toBe(2);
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
