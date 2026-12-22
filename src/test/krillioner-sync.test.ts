import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { applyServerRecord } from "@/lib/account/sync";
import {
  accountGameOf,
  loadModeState,
  migrateToAccountRecords,
  saveModeState,
  syncKey,
} from "@/components/games/krillioner/net";
import { newModeState, stateKey } from "@/lib/games/krillioner";
import type { ModeState } from "@/lib/games/krillioner";

const recordSchema = z.object({
  finished: z.boolean(),
  finishedAt: z.number().nullable(),
  qi: z.number(),
  updatedAt: z.number(),
});

function readRecord(key: string): z.infer<typeof recordSchema> {
  return recordSchema.parse(JSON.parse(window.localStorage.getItem(key) ?? "{}"));
}

const finishedState = (): ModeState => ({ ...newModeState(), deadlineAt: 1000, qi: 7 });

class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
});

describe("krillioner account records", () => {
  it("saves each mode as an account record with merge meta", () => {
    saveModeState("rare", 2, { ...newModeState(), qi: 3 });
    const record = readRecord(syncKey("rare", 2));
    expect(syncKey("rare", 2)).toBe("krillioner-rare_day2");
    expect(record).toMatchObject({ finished: false, finishedAt: null, qi: 3 });
    expect(record.updatedAt).toBeGreaterThan(0);
    saveModeState("rare", 2, finishedState());
    const done = readRecord(syncKey("rare", 2));
    expect(done.finished).toBe(true);
    expect(done.finishedAt).not.toBeNull();
  });

  it("keeps the first finish time on later saves", () => {
    window.localStorage.setItem(
      syncKey("common", 1),
      JSON.stringify({ ...finishedState(), finished: true, finishedAt: 5, updatedAt: 5 }),
    );
    saveModeState("common", 1, finishedState());
    const record = readRecord(syncKey("common", 1));
    expect(record.finishedAt).toBe(5);
  });

  it("copies by-date days into account records once", () => {
    window.localStorage.setItem(stateKey("rare", 0), JSON.stringify(finishedState()));
    migrateToAccountRecords();
    const record = readRecord(syncKey("rare", 0));
    expect(record).toMatchObject({ finished: true, finishedAt: 1000, qi: 7, updatedAt: 1000 });
    expect(window.localStorage.getItem(syncKey("common", 0))).toBeNull();
  });

  it("opens a day finished on another device as finished", () => {
    window.localStorage.setItem(stateKey("rare", 2), JSON.stringify({ ...newModeState(), qi: 2 }));
    migrateToAccountRecords();
    const server = {
      blob: JSON.stringify({ ...finishedState(), finished: true, finishedAt: 9, updatedAt: 9 }),
      day: 2,
      finished: true,
      finishedAt: 9,
      updatedAt: 9,
    };
    expect(applyServerRecord(accountGameOf("rare"), server)).toBe(2);
    expect(loadModeState("rare", 2)?.qi).toBe(7);
  });

  it("keeps a finished day over a game started by accident on another device", () => {
    window.localStorage.setItem(stateKey("rare", 2), JSON.stringify(finishedState()));
    migrateToAccountRecords();
    const started = { ...newModeState(), qi: 1 };
    const server = {
      blob: JSON.stringify({ ...started, finished: false, finishedAt: null, updatedAt: 9e12 }),
      day: 2,
      finished: false,
      finishedAt: null,
      updatedAt: 9e12,
    };
    expect(applyServerRecord(accountGameOf("rare"), server)).toBeNull();
    expect(loadModeState("rare", 2)?.qi).toBe(7);
  });
});
