import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { getAccountState, refreshAccount } from "@/lib/account/client";
import { pick } from "@/lib/account/merge";
import { applyServerRecord, syncGame } from "@/lib/account/sync";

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

const pushedSchema = z.object({
  game: z.string(),
  records: z.array(z.object({ day: z.number() })),
  since: z.union([z.number(), z.string()]),
});

interface Call {
  path: string;
  body: string | null;
  headers: HeadersInit | undefined;
}

/**
 * Fakes the accounts API: `/me` answers the given user, `/sync` answers the given records.
 *
 * @param calls - Receives every request.
 * @param serverRecords - Records `/sync` returns.
 * @param since - Cursor `/sync` returns.
 */
function fakeApi(calls: Array<Call>, serverRecords: ReadonlyArray<object>, since: number): void {
  vi.stubGlobal(
    "fetch",
    vi.fn((path: string, init: RequestInit) => {
      const body = z.string().safeParse(init.body);
      calls.push({ body: body.success ? body.data : null, headers: init.headers, path });
      const reply =
        path === "/api/me"
          ? { identities: [{ email: "a@b.c", provider: "email" }], user: { id: 7, initial: "А", name: "Аня" } }
          : { records: serverRecords, since };
      return Promise.resolve(
        new Response(JSON.stringify(reply), { headers: { "content-type": "application/json" } }),
      );
    }),
  );
}

interface Fields {
  finished?: boolean;
  finishedAt?: number;
  updatedAt: number;
}

function record(fields: Readonly<Fields>): string {
  return JSON.stringify({ started: true, state: {}, ...fields });
}

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
});

describe("merge rule (accounts spec 6.1)", () => {
  const base = { finishedAt: null, updatedAt: 1 };
  it("prefers the finished record", () => {
    const open = { ...base, finished: false, updatedAt: 9 };
    const done = { ...base, finished: true };
    expect(pick(open, done)).toBe(done);
    expect(pick(done, open)).toBe(done);
  });
  it("prefers the first completion of two finished", () => {
    const early = { finished: true, finishedAt: 5, updatedAt: 1 };
    const late = { finished: true, finishedAt: 8, updatedAt: 20 };
    expect(pick(late, early)).toBe(early);
  });
  it("prefers the newer of two unfinished, the held one on a tie", () => {
    const a = { ...base, finished: false };
    const b = { ...base, finished: false };
    expect(pick(a, b)).toBe(a);
    expect(pick(a, { ...b, updatedAt: 2 })).not.toBe(a);
  });
});

describe("applyServerRecord", () => {
  it("writes a server day this browser lacks and keeps a local finished one", () => {
    const blob = record({ finished: true, finishedAt: 10, updatedAt: 10 });
    expect(applyServerRecord("g", { blob, day: 3, finished: true, finishedAt: 10, updatedAt: 10 })).toBe(3);
    expect(localStorage.getItem("g_day3")).toBe(blob);
    const later = record({ finished: true, finishedAt: 50, updatedAt: 50 });
    expect(
      applyServerRecord("g", { blob: later, day: 3, finished: true, finishedAt: 50, updatedAt: 50 }),
    ).toBeNull();
    expect(localStorage.getItem("g_day3")).toBe(blob);
  });
});

describe("sync", () => {
  it("first sync offers every local day, takes in server days and keeps the cursor", async () => {
    const calls: Array<Call> = [];
    const server = record({ finished: true, finishedAt: 100, updatedAt: 100 });
    fakeApi(calls, [{ blob: server, day: 2, finished: true, finishedAt: 100, updatedAt: 100 }], 42);
    localStorage.setItem("g_day1", record({ finished: false, updatedAt: 5 }));
    localStorage.setItem("g_day0", record({ finished: true, finishedAt: 3, updatedAt: 3 }));
    localStorage.setItem("other_day1", record({ updatedAt: 5 }));

    expect((await refreshAccount())?.name).toBe("Аня");
    expect(getAccountState().email).toBe("a@b.c");
    expect(await syncGame("g")).toEqual([2]);

    const push = pushedSchema.parse(JSON.parse(calls[1]?.body ?? "null"));
    expect(push.since).toBe(0);
    expect(push.records.map((each) => each.day)).toEqual([0, 1]);
    expect(calls[1]?.headers).toMatchObject({ "X-Acct": "1" });
    expect(localStorage.getItem("g_day2")).toBe(server);
    expect(localStorage.getItem("acct_since_g")).toBe("42");
    expect(localStorage.getItem("acct_mark_g")).toBe("5");

    localStorage.setItem("g_day1", record({ finished: false, updatedAt: 9 }));
    await syncGame("g");
    const second = pushedSchema.parse(JSON.parse(calls[2]?.body ?? "null"));
    expect(second.since).toBe(42);
    expect(second.records.map((each) => each.day)).toEqual([1, 2]);
  });
});
