import { afterEach, describe, expect, it, vi } from "vitest";

import { formatPlayTime, makeTimer } from "@/lib/game/timer";

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { configurable: true, value });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("play timer", () => {
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it("counts only while running and visible, from the saved time", () => {
    vi.useFakeTimers({ toFake: ["performance", "Date"] });
    const timer = makeTimer(1000);
    vi.advanceTimersByTime(5000);
    expect(timer.elapsed()).toBe(1000);
    timer.start();
    vi.advanceTimersByTime(2000);
    setHidden(true);
    vi.advanceTimersByTime(60_000);
    setHidden(false);
    vi.advanceTimersByTime(500);
    expect(timer.stop()).toBe(3500);
    vi.advanceTimersByTime(9000);
    expect(timer.elapsed()).toBe(3500);
    expect(timer.running()).toBe(false);
    timer.destroy();
  });

  it("formats time as the originals do", () => {
    expect(formatPlayTime(0)).toBe("0:00");
    expect(formatPlayTime(247_400)).toBe("4:07");
    expect(formatPlayTime(3_725_000)).toBe("1:02:05");
  });
});
