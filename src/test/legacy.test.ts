import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { loadPlayer, newPlayer, savePlayer } from "@/lib/game/player";
import { emptyProgress, withEntry } from "@/lib/games/progress";
import { legacyRecordOf, mergeLegacy, readAllLegacy, seenKey } from "@/lib/legacy/games";
import type { LegacyAdapter } from "@/lib/legacy/games";
import { kotorybFromLegacy, kotorybToLegacy, mergeKotorybLegacy } from "@/lib/legacy/kotoryb";
import { parseLegacy, readLegacyDays } from "@/lib/legacy/storage";
import type { LegacyRecord } from "@/lib/legacy/storage";

const NOW = new Date(2026, 11, 6, 12).getTime();

const oldState = z.object({ n: z.number() });
const newState = z.object({ count: z.number() });

/** Test adapter: the original state is `{ n }`, this app's state is `{ count }`. */
const counter: LegacyAdapter = {
  game: "counter",
  legacyId: "counter-old",
  toEntry: (record) => {
    const parsed = oldState.safeParse(record.state);
    if (!parsed.success) {
      return null;
    }
    const finished = record.finished === true;
    return {
      finished,
      state: { count: parsed.data.n },
      summary: finished ? String(parsed.data.n) : "",
    };
  },
  toLegacy: (state, finished, result) => {
    const parsed = newState.safeParse(state);
    return parsed.success
      ? { result: finished ? result : null, state: { n: parsed.data.count } }
      : null;
  },
};

function legacyOf(
  days: ReadonlyArray<[number, LegacyRecord]>,
): Map<string, Map<number, LegacyRecord>> {
  return new Map([["counter", new Map(days)]]);
}

/** In-memory Storage: the test window has none. */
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

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
});

describe("carrying over the original apps' days", () => {
  it("takes in a finished day the new app has never seen", () => {
    const merged = mergeLegacy(
      emptyProgress(),
      legacyOf([[3, { finished: true, state: { n: 5 }, updatedAt: 100 }]]),
      [counter],
    );
    expect(merged.days["counter"]?.["3"]).toEqual({
      finished: true,
      state: { count: 5 },
      summary: "5",
    });
    expect(merged.legacySeen[seenKey("counter", 3)]).toBe(100);
  });

  it("does not bring back a day already taken in, so replaying here sticks", () => {
    const first = mergeLegacy(
      emptyProgress(),
      legacyOf([[3, { finished: true, state: { n: 5 }, updatedAt: 100 }]]),
      [counter],
    );
    const replayed = withEntry(first, "counter", 3, null);
    const again = mergeLegacy(
      replayed,
      legacyOf([[3, { finished: true, state: { n: 5 }, updatedAt: 100 }]]),
      [counter],
    );
    expect(again.days["counter"]?.["3"]).toBeUndefined();
  });

  it("takes in a day played later in the old design", () => {
    const first = mergeLegacy(
      emptyProgress(),
      legacyOf([[3, { finished: false, state: { n: 1 }, updatedAt: 100 }]]),
      [counter],
    );
    const later = mergeLegacy(
      first,
      legacyOf([[3, { finished: true, state: { n: 7 }, updatedAt: 200 }]]),
      [counter],
    );
    expect(later.days["counter"]?.["3"]?.summary).toBe("7");
  });

  it("never replaces a finished day with an unfinished one", () => {
    const done = withEntry(emptyProgress(), "counter", 3, {
      finished: true,
      state: { count: 9 },
      summary: "9",
    });
    const merged = mergeLegacy(
      done,
      legacyOf([[3, { finished: false, state: { n: 1 }, updatedAt: 100 }]]),
      [counter],
    );
    expect(merged.days["counter"]?.["3"]?.summary).toBe("9");
  });

  it("leaves unreadable records alone", () => {
    const merged = mergeLegacy(
      emptyProgress(),
      legacyOf([[3, { finished: true, state: "junk", updatedAt: 100 }]]),
      [counter],
    );
    expect(merged.days["counter"]?.["3"]).toBeUndefined();
  });

  it("uses finishedAt or startedAt when an old record has no updatedAt", () => {
    const merged = mergeLegacy(
      emptyProgress(),
      legacyOf([[1, { finished: true, finishedAt: 50, startedAt: 10, state: { n: 2 } }]]),
      [counter],
    );
    expect(merged.legacySeen[seenKey("counter", 1)]).toBe(50);
  });

  it("reads only the day keys of the asked games", () => {
    window.localStorage.setItem("counter-old_day4", JSON.stringify({ state: { n: 1 } }));
    window.localStorage.setItem("counter-old_day-1", JSON.stringify({ state: { n: 2 } }));
    window.localStorage.setItem("counter-old_sent_finish_day4", "1");
    window.localStorage.setItem("other_day4", JSON.stringify({ state: { n: 3 } }));
    window.localStorage.setItem("counter-old_day5", "{broken");
    const days = readAllLegacy([counter]).get("counter");
    expect([...(days?.keys() ?? [])].toSorted((a, b) => a - b)).toEqual([-1, 4]);
    expect(readLegacyDays(["other"]).get("other")?.size).toBe(1);
  });

  it("keeps the original fields and times when writing a day back", () => {
    const previous = parseLegacy(
      JSON.stringify({
        elapsedMs: 4000,
        live: true,
        result: null,
        started: true,
        startedAt: 10,
        state: { n: 1 },
        extra: "kept",
      }),
    );
    const record = legacyRecordOf(
      { result: { score: 3 }, state: { n: 3 } },
      true,
      undefined,
      previous,
      false,
      NOW,
    );
    expect(record).toMatchObject({
      elapsedMs: 4000,
      extra: "kept",
      finished: true,
      finishedAt: NOW,
      live: true,
      result: { score: 3 },
      startedAt: 10,
      state: { n: 3 },
    });
    const fresh = legacyRecordOf(
      { result: null, state: { n: 1 } },
      false,
      undefined,
      null,
      true,
      NOW,
    );
    expect(fresh).toMatchObject({ finished: false, finishedAt: null, live: true, startedAt: NOW });
    const timed = legacyRecordOf(
      { result: { score: 3 }, state: { n: 3 } },
      true,
      7000,
      previous,
      true,
      NOW,
    );
    expect(timed).toMatchObject({ elapsedMs: 7000, result: { ms: 7000, score: 3 } });
  });
});

describe("Которыб's original days", () => {
  const original = {
    done: true,
    finished: true,
    finishedAt: 500,
    guesses: ["кот", "", null, "собака", "x", "y", "z", "a", "b", "c"],
    i: 10,
    live: true,
    results: ["win", "lose", "half", "lose", "win", "win", "win", "win", "win", "win"],
    updatedAt: 600,
  };

  it("reads a skipped article as a skip and missing guesses as empty", () => {
    const record = kotorybFromLegacy(original);
    expect(record?.results.slice(0, 4)).toEqual(["win", "skip", "half", "lose"]);
    expect(record?.guesses.slice(0, 4)).toEqual(["кот", "", "", "собака"]);
    expect(record?.live).toBe(true);
  });

  it("writes a day back the way the original saves it", () => {
    const record = kotorybFromLegacy(original);
    expect(record).not.toBeNull();
    if (record !== null) {
      const back = kotorybToLegacy(record, original, NOW);
      expect(back).toMatchObject({
        done: true,
        finished: true,
        finishedAt: 500,
        i: 10,
        results: original.results,
      });
      expect(back["guesses"]).toEqual(["кот", "", "", "собака", "x", "y", "z", "a", "b", "c"]);
    }
  });

  it("points at the first open article of an unfinished day", () => {
    const back = kotorybToLegacy(
      { guesses: ["a", "", ""], live: false, results: ["win", null, null] },
      null,
      NOW,
    );
    expect(back).toMatchObject({ done: false, finished: false, finishedAt: null, i: 1 });
  });

  it("merges original days into the player once", () => {
    const merged = mergeKotorybLegacy(newPlayer(), new Map([[157, original]]));
    expect(merged.days["157"]?.results[0]).toBe("win");
    expect(merged.legacySeen["157"]).toBe(600);
    const cleared = { ...merged, days: {} };
    expect(mergeKotorybLegacy(cleared, new Map([[157, original]])).days["157"]).toBeUndefined();
  });

  it("round-trips through this browser's storage", () => {
    window.localStorage.setItem("rucatfish_day157", JSON.stringify(original));
    const player = loadPlayer();
    expect(player.days["157"]?.results[1]).toBe("skip");
    const day158 = { guesses: ["кит"], live: true, results: ["win" as const] };
    const saved = savePlayer({ ...player, days: { ...player.days, "158": day158 } });
    const stored = parseLegacy(window.localStorage.getItem("rucatfish_day158"));
    expect(stored).toMatchObject({ done: true, finished: true, i: 1, results: ["win"] });
    expect(saved.legacySeen["158"]).toBe(stored?.updatedAt);
    expect(loadPlayer().days["158"]).toEqual(day158);
  });
});
