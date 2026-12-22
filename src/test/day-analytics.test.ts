import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { dayOutcomeOf, useDayAnalytics } from "@/hooks/use-day-analytics";
import type { DayOutcome } from "@/hooks/use-day-analytics";
import type { Properties } from "@/lib/analytics";
import { RESULTS_GAMES } from "@/lib/results/games";

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();

  public get length(): number {
    return this.items.size;
  }

  public clear(): void {
    this.items.clear();
  }

  public getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  public key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }

  public removeItem(key: string): void {
    this.items.delete(key);
  }

  public setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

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
      [
        "day_finished",
        {
          day: 3,
          game: "krugozor",
          hints: null,
          is_today: true,
          ms: 42_000,
          outcome: null,
          score: 7,
        },
      ],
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

describe("dayOutcomeOf", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", new MemoryStorage());
  });

  it("reads a given-up day with its hints from the original record", () => {
    localStorage.setItem(
      "worldplay-ru_day5",
      JSON.stringify({
        elapsedMs: 9000,
        finished: true,
        result: { gaveUp: true, hints: 2, won: false },
      }),
    );
    expect(dayOutcomeOf(RESULTS_GAMES.get("kuda-letim"), 5)).toEqual({
      hints: 2,
      ms: 9000,
      outcome: "gave_up",
      score: null,
    });
  });

  it("counts acrostic letters and words as hints, and a plain finish as solved", () => {
    localStorage.setItem(
      "acrostic-ru_day4",
      JSON.stringify({ finished: true, result: { ms: 1000, reveals: { letters: 2, words: 1 } } }),
    );
    expect(dayOutcomeOf(RESULTS_GAMES.get("akrosstih"), 4)).toMatchObject({
      hints: 3,
      outcome: "solved",
    });
  });

  it("knows nothing without a record", () => {
    expect(dayOutcomeOf(RESULTS_GAMES.get("akrosstih"), 1)).toEqual({
      hints: null,
      ms: null,
      outcome: null,
      score: null,
    });
  });
});
