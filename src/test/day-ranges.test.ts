import { describe, expect, it } from "vitest";

import { dayRangeOf, lastOpenDay, neighbourDays, openDay } from "@/lib/games/day-ranges";
import { KRILLIONER_ID, KRILLIONER_LAST_DAY } from "@/lib/games/krillioner";

const RANGE = { first: -3, last: 20 };

describe("open days, as the originals' platform/unlock.js resolveDay", () => {
  it("reads the synced ranges", () => {
    expect(dayRangeOf("kuda-letim")).toEqual({ first: 0, last: 999 });
    expect(dayRangeOf("kotoryb")).toEqual({ first: -1, last: 271 });
    expect(dayRangeOf("no-such-game")).toBeNull();
  });

  it("stops players at today or the last day, the owner at the last day", () => {
    expect(lastOpenDay(RANGE, 10, false)).toBe(10);
    expect(lastOpenDay(RANGE, 25, false)).toBe(20);
    expect(lastOpenDay(RANGE, 10, true)).toBe(20);
    expect(lastOpenDay(RANGE, 25, true)).toBe(25);
    expect(lastOpenDay(null, 10, true)).toBe(10);
  });

  it("falls back to the last open day for players", () => {
    expect(openDay(RANGE, 5, 10, false)).toBe(5);
    expect(openDay(RANGE, -3, 10, false)).toBe(-3);
    expect(openDay(RANGE, -4, 10, false)).toBe(10);
    expect(openDay(RANGE, 15, 10, false)).toBe(10);
    expect(openDay(RANGE, 15, 10, true)).toBe(15);
    expect(openDay(RANGE, 21, 10, true)).toBe(10);
    expect(openDay(RANGE, undefined, 10, true)).toBe(10);
  });

  it("links the day before and, once it opens, the day after", () => {
    expect(neighbourDays(RANGE, 10, 11, false)).toEqual({ after: 11, before: 9 });
    expect(neighbourDays(RANGE, 10, 10, false)).toEqual({ after: null, before: 9 });
    expect(neighbourDays(RANGE, 10, 10, true)).toEqual({ after: 11, before: 9 });
    expect(neighbourDays(RANGE, 20, 25, true)).toEqual({ after: 21, before: 19 });
    expect(neighbourDays(RANGE, 0, 10, false)).toEqual({ after: 1, before: null });
    expect(neighbourDays({ first: 3, last: 20 }, 3, 10, false)).toEqual({ after: 4, before: null });
  });

  it("keeps the krillioner's days in step with its newest built day (rerun `bun run sync:days` after a new day)", () => {
    expect(dayRangeOf(KRILLIONER_ID)).toEqual({ first: 0, last: KRILLIONER_LAST_DAY });
  });
});
