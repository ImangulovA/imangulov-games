import { describe, expect, it } from "vitest";

import { dayRangeOf, lastOpenDay, openDay } from "@/lib/games/day-ranges";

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
});
