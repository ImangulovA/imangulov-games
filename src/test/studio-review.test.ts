import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  CANDIDATE_DAY,
  asMark,
  countMarks,
  fetchMarks,
  fetchPack,
  fetchPacks,
  markKey,
  pickDay,
  saveMark,
  splitAnswer,
} from "@/lib/studio/review";

const jsonSchema = z.json();
type ApiBody = z.infer<typeof jsonSchema>;

function reply(status: number, body: ApiBody): Response {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

const PACK = {
  built: "2026-12-28",
  candidates: [],
  days: [
    {
      date: "28.12.2026",
      day: 24,
      puzzles: [
        {
          difficulty: 1,
          engine: "pairs",
          id: "hits-2000s",
          n: 1,
          prompt: "Сопоставьте",
          reserve: [{ item: "Umbrella → Рианна", no: "r1", why: "затёртый хит" }],
          rows: [{ answer: "Келли Кларксон", no: "1", task: "Since U Been Gone" }],
          section: "Музыка",
          title: "Хиты нулевых",
        },
      ],
    },
  ],
  game: "krugozor",
  id: "krugozor_2026-12-28_days24-24",
  supply: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("studio review data", () => {
  it("splits answers and recognises marks", () => {
    expect(splitAnswer("такса|таксик| такс")).toEqual({
      main: "такса",
      variants: ["таксик", "такс"],
    });
    expect(splitAnswer("")).toEqual({ main: "", variants: [] });
    expect(asMark("в")).toBe("в");
    expect(asMark("bogus")).toBe("");
  });

  it("picks the day to show: asked for, candidates, else the first", () => {
    const days = [
      { date: "01.01.2027", day: 27, puzzles: [] },
      { date: "02.01.2027", day: 28, puzzles: [] },
    ];
    const plain = { candidates: [], days, supply: [] };
    expect(pickDay(plain)).toBe(27);
    expect(pickDay(plain, 28)).toBe(28);
    expect(pickDay(plain, 99)).toBe(27);
    expect(pickDay(plain, CANDIDATE_DAY)).toBe(27);
    const withSupply = { candidates: [], days, supply: ["Запас: 3 дня"] };
    expect(pickDay(withSupply, CANDIDATE_DAY)).toBe(CANDIDATE_DAY);
    expect(pickDay({ candidates: [], days: [], supply: [] }, 5)).toBeUndefined();
    expect(pickDay({ candidates: [], days: [], supply: ["x"] })).toBe(CANDIDATE_DAY);
  });

  it("counts touched rows and rows that ask for a change", () => {
    const marks = new Map([
      [markKey(24, "a", "1"), { comment: "", mark: "ok" as const }],
      [markKey(24, "a", "2"), { comment: "", mark: "x" as const }],
      [markKey(24, "a", "3"), { comment: "почему", mark: "ok" as const }],
      [markKey(24, "a", "4"), { comment: "", mark: "" as const }],
    ]);
    expect(countMarks(marks)).toEqual({ flagged: 2, touched: 3 });
  });

  it("reads packs, a pack and its marks", async () => {
    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = z.string().parse(input);
      if (url.startsWith("/api/review/packs")) {
        return Promise.resolve(reply(200, { packs: [{ createdAt: 1, id: PACK.id }] }));
      }
      if (url.startsWith("/api/review/pack")) {
        return Promise.resolve(reply(200, { pack: PACK }));
      }
      return Promise.resolve(
        reply(200, {
          marks: [
            { comment: "c", day: 24, item: "r1", mark: "в", puzzle: "hits-2000s", updatedAt: 1 },
          ],
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchPacks("krugozor")).resolves.toEqual({ kind: "ok", value: [PACK.id] });
    await expect(fetchPack(PACK.id)).resolves.toMatchObject({ kind: "ok", value: { id: PACK.id } });
    const marks = await fetchMarks(PACK.id);
    expect(marks.kind === "ok" ? marks.value.get(markKey(24, "hits-2000s", "r1")) : null).toEqual({
      comment: "c",
      mark: "в",
    });
    expect(fetchMock.mock.calls.map(([url]) => z.string().parse(url))).toEqual([
      "/api/review/packs?game=krugozor",
      `/api/review/pack?id=${PACK.id}`,
      `/api/review?pack=${PACK.id}`,
    ]);
  });

  it("tells signed-out from not the owner", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(reply(401, { error: "unauthorized" })));
    await expect(fetchPacks("krugozor")).resolves.toEqual({ error: "signed-out", kind: "error" });
    vi.stubGlobal("fetch", () => Promise.resolve(reply(403, { error: "forbidden" })));
    await expect(fetchPack("x")).resolves.toEqual({ error: "forbidden", kind: "error" });
  });

  it("saves a mark with the CSRF header and reports failure", async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(reply(200, { ok: true, updatedAt: 1 })),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      saveMark("p", -1, "hits-2000s", "0", { comment: "весь пазл скучный", mark: "x" }),
    ).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/review");
    expect(init).toMatchObject({ headers: { "X-Acct": "1" }, method: "POST" });
    expect(JSON.parse(z.string().parse(init?.body))).toEqual({
      comment: "весь пазл скучный",
      day: -1,
      item: "0",
      mark: "x",
      pack: "p",
      puzzle: "hits-2000s",
    });
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    await expect(saveMark("p", 1, "a", "1", { comment: "", mark: "ok" })).resolves.toBe(false);
  });
});
