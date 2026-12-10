import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { compare, articleShares, kotorybDayResult, rowCatch } from "@/lib/game/others";
import type { Aggregates } from "@/lib/game/stats-api";
import { BROWSER_ID_KEY, cachedPlace, fetchResults, submitResult } from "@/lib/results/client";
import type { ResultRow } from "@/lib/results/client";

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

const sentSchema = z.object({
  anonId: z.string(),
  browserId: z.string().nullable(),
  archive: z.boolean(),
  cols: z.record(z.string(), z.string()),
  day: z.number(),
  game: z.string(),
  ms: z.number(),
  outcome: z.string(),
  score: z.number(),
});

function reply(status: number, body: string): Response {
  return new Response(body, {
    headers: { "content-type": "application/json" },
    status,
  });
}

const ROW: ResultRow = {
  anon: true,
  archive: false,
  cols: { Улов: "🐈🐠🐟" },
  me: false,
  ms: 0,
  name: null,
  outcome: "solved",
  place: 1,
  score: 1.5,
  signedIn: false,
  tag: "54ab",
};

describe("results client", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", new MemoryStorage());
  });

  it("sends a Которыб day once, in the original's format and keys", async () => {
    const bodies: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init: RequestInit) => {
        bodies.push(z.string().parse(init.body));
        return Promise.resolve(
          reply(200, JSON.stringify({ ok: true, place: 3, players: 10, recorded: true })),
        );
      }),
    );
    const result = kotorybDayResult({
      guesses: [],
      live: false,
      results: ["win", "half", "lose", "skip"],
    });
    expect(await submitResult("rucatfish", 42, result)).toEqual({ place: 3, players: 10 });
    expect(await submitResult("rucatfish", 42, result)).toEqual({ place: 3, players: 10 });
    expect(bodies).toHaveLength(1);
    const sent = sentSchema.parse(JSON.parse(bodies[0] ?? "{}"));
    expect(sent).toMatchObject({
      archive: true,
      cols: { Улов: "🐈🐠🐟🐟" },
      day: 42,
      game: "rucatfish",
      ms: 0,
      outcome: "solved",
      score: 1.5,
    });
    expect(sent.anonId).toBe(localStorage.getItem("rucatfish_cid"));
    expect(localStorage.getItem("rucatfish_sent_result_day42")).toBe("1");
    expect(cachedPlace("rucatfish", 42)).toEqual({ place: 3, players: 10 });
  });

  it("sends one browser id shared by every game, and none when statistics are off", async () => {
    const bodies: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init: RequestInit) => {
        bodies.push(z.string().parse(init.body));
        return Promise.resolve(reply(200, JSON.stringify({ ok: true, place: 1, players: 1, recorded: true })));
      }),
    );
    const result = kotorybDayResult({ guesses: [], live: false, results: ["win"] });
    await submitResult("rucatfish", 1, result);
    await submitResult("acrostic-ru", 1, result);
    localStorage.setItem("ig-analytics-off", "1");
    await submitResult("anagram", 1, result);
    const [first, second, third] = bodies.map((body) => sentSchema.parse(JSON.parse(body)));
    const shared = localStorage.getItem(BROWSER_ID_KEY);
    expect(shared).not.toBeNull();
    expect(first?.browserId).toBe(shared);
    expect(second?.browserId).toBe(shared);
    expect(first?.anonId).not.toBe(second?.anonId);
    expect(third?.browserId).toBeNull();
    expect(third?.anonId).toBe(localStorage.getItem("anagram_cid"));
  });

  it("does not send a day the old design already sent", async () => {
    localStorage.setItem("rucatfish_sent_result_day7", "1");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await submitResult("rucatfish", 7, kotorybDayResult({ guesses: [], live: true, results: [] }));
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("retries after a network failure or a host without the API, stops after a 400", async () => {
    const result = kotorybDayResult({ guesses: [], live: true, results: ["win"] });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    expect(await submitResult("rucatfish", 1, result)).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("<html>", { status: 404 }))),
    );
    expect(await submitResult("rucatfish", 1, result)).toBeNull();
    expect(localStorage.getItem("rucatfish_sent_result_day1")).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(reply(400, JSON.stringify({ error: "bad_score" })))),
    );
    await submitResult("rucatfish", 1, result);
    expect(localStorage.getItem("rucatfish_sent_result_day1")).toBe("rejected");
  });

  it("reads a page and remembers the player's place", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          reply(
            200,
            JSON.stringify({
              me: { ...ROW, me: true, place: 2 },
              next: null,
              players: 5,
              rows: [ROW],
              total: 5,
            }),
          ),
        ),
      ),
    );
    const page = await fetchResults("rucatfish", 9);
    expect(page?.rows).toHaveLength(1);
    expect(cachedPlace("rucatfish", 9)).toEqual({ place: 2, players: 5 });
  });

  it("reads extra columns the old design sent as numbers", async () => {
    const old = { ...ROW, cols: { Подсказки: 3 } };
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          reply(200, JSON.stringify({ me: null, next: null, players: 1, rows: [old], total: 1 })),
        ),
      ),
    );
    const page = await fetchResults("worldplay-ru", 1);
    expect(page?.rows[0]?.cols).toEqual({ Подсказки: "3" });
  });
});

describe("others", () => {
  it("shows the original's catch in this design's emoji", () => {
    expect(rowCatch(ROW)).toBe("🐱😼🐠");
  });

  const agg: Aggregates = {
    allTimeAvg: 5,
    avgByDay: {
      "1": { avg: 6, n: 4 },
      "2": { avg: 3, n: 4 },
      "3": { avg: 9, n: 2 },
      "9": { avg: 1, n: 5 },
    },
    dist: { "1": { "8": 1, "12": 2, "16": 1 } },
    ok: true,
    puzzle: { "1": { "0": { half: 1, miss: 1, win: 2 } } },
  };

  it("counts shares per article", () => {
    expect(articleShares(agg, 1, 2)).toEqual([{ half: 25, players: 4, win: 50 }, null]);
    expect(articleShares(null, 1, 1)).toEqual([null]);
  });

  it("compares the player's days as the original stats page", () => {
    const result = compare(agg, [{ index: 1, live: true, points: 6, size: 10 }], 5);
    expect(result.beaten).toEqual([{ above: 0.25, average: 6, index: 1, points: 6 }]);
    expect(result.easy.map((day) => day.index)).toEqual([1, 2]);
    expect(result.hard.map((day) => day.index)).toEqual([2, 1]);
    expect(result.allTime).toBe(5);
  });
});
