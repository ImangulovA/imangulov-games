import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDayAnalytics } from "@/hooks/use-day-analytics";
import type { DayOutcome } from "@/hooks/use-day-analytics";
import type { Properties } from "@/lib/analytics";

const track = vi.fn<(event: string, properties: Properties) => void>();

interface Props {
  day: number | null;
  started: boolean;
  finished: boolean;
}

const outcome = (): DayOutcome => ({ ms: 42_000, score: 7 });

function mount(initial: Props): (next: Props) => void {
  const { rerender } = renderHook(
    (props: Props) => {
      useDayAnalytics("krugozor", props.day, true, props.started, props.finished, outcome, track);
    },
    { initialProps: initial },
  );
  return (next) => {
    rerender(next);
  };
}

describe("useDayAnalytics", () => {
  beforeEach(() => {
    track.mockClear();
  });

  it("sends start and finish when they happen on the page", () => {
    const next = mount({ day: null, finished: false, started: false });
    next({ day: 3, finished: false, started: false });
    next({ day: 3, finished: false, started: true });
    next({ day: 3, finished: true, started: true });
    expect(track.mock.calls).toEqual([
      ["day_started", { day: 3, game: "krugozor", is_today: true }],
      ["day_finished", { day: 3, game: "krugozor", is_today: true, ms: 42_000, score: 7 }],
    ]);
  });

  it("sends nothing for a day already started or finished on an earlier visit", () => {
    const next = mount({ day: null, finished: false, started: false });
    next({ day: 3, finished: true, started: true });
    next({ day: 3, finished: true, started: true });
    expect(track).not.toHaveBeenCalled();
  });

  it("takes a switch to another day as a new baseline", () => {
    const next = mount({ day: 3, finished: false, started: false });
    next({ day: 2, finished: true, started: true });
    expect(track).not.toHaveBeenCalled();
  });
});
