import { describe, expect, it } from "vitest";

import { flapFrames } from "@/components/games/krillioner/Flap";

describe("flapFrames", () => {
  it("stops on the sum", () => {
    const frames = flapFrames("", "8\u00A0000\u00A0₽");
    expect(frames.at(-1)).toBe("8\u00A0000\u00A0₽");
    expect(frames.length).toBeGreaterThanOrEqual(6);
  });

  it("keeps the digits that do not change", () => {
    const frames = flapFrames("300\u00A0₽", "1\u00A0300\u00A0₽");
    expect(frames.at(-1)).toBe("1\u00A0300\u00A0₽");
    for (const frame of frames) {
      expect(frame.slice(-5)).toBe("300\u00A0₽");
    }
  });

  it("leaves signs and separators in place", () => {
    for (const frame of flapFrames("", "+\u00A0£1,000")) {
      expect(frame.startsWith("+\u00A0£")).toBe(true);
      expect(frame.charAt(4)).toBe(",");
    }
  });
});
