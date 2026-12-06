import { z } from "zod";

import { queuePush } from "@/lib/account/sync";

/**
 * One day as the original games keep it in localStorage under `<legacy id>_day<N>`.
 * Source: each game repo's `app/src/lib/platform/storage.js` (Которыб: `app/src/lib/acct.js`).
 * Unknown fields are kept, so a write-back never drops what the original game stored.
 */
export const legacyRecordSchema = z.looseObject({
  elapsedMs: z.number().optional(),
  finished: z.boolean().optional(),
  finishedAt: z.number().nullable().optional(),
  live: z.boolean().optional(),
  result: z.json().optional(),
  started: z.boolean().optional(),
  startedAt: z.number().nullable().optional(),
  state: z.json().optional(),
  updatedAt: z.number().optional(),
});
export type LegacyRecord = z.infer<typeof legacyRecordSchema>;
/** Any value the original apps store: they keep JSON only. */
export type LegacyJson = z.infer<ReturnType<typeof z.json>>;

const DAY_PATTERN = /^(.+)_day(-?\d+)$/u;

/**
 * Tells when a legacy record last changed; records saved before `updatedAt` existed fall back the way
 * the original sync does (`finishedAt || startedAt || 0`).
 *
 * @param record - Legacy record.
 * @returns Time in ms since epoch, 0 when unknown.
 */
export function stampOf(record: Readonly<LegacyRecord>): number {
  return record.updatedAt ?? record.finishedAt ?? record.startedAt ?? 0;
}

/**
 * Parses one stored value.
 *
 * @param raw - Stored text.
 * @returns The record, or null when it is not a readable record.
 */
export function parseLegacy(raw: string | null): LegacyRecord | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed = legacyRecordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Reads every day this browser has for the given legacy game ids.
 *
 * @param ids - Legacy game ids, such as `krugozor-ru`.
 * @returns Records by legacy id and day index.
 */
export function readLegacyDays(
  ids: ReadonlyArray<string>,
): Map<string, Map<number, LegacyRecord>> {
  const out = new Map<string, Map<number, LegacyRecord>>();
  try {
    const storage = window.localStorage;
    for (let position = 0; position < storage.length; position += 1) {
      const key = storage.key(position);
      const match = key === null ? null : DAY_PATTERN.exec(key);
      const id = match?.[1];
      const day = match?.[2];
      if (key !== null && id !== undefined && day !== undefined && ids.includes(id)) {
        const record = parseLegacy(storage.getItem(key));
        if (record !== null) {
          const days = out.get(id) ?? new Map<number, LegacyRecord>();
          days.set(Number(day), record);
          out.set(id, days);
        }
      }
    }
  } catch {
    /* Storage is unavailable: nothing to carry over. */
  }
  return out;
}

/**
 * Reads one legacy day.
 *
 * @param id - Legacy game id.
 * @param day - Day index.
 * @returns The record, or null.
 */
export function readLegacyDay(id: string, day: number): LegacyRecord | null {
  try {
    return parseLegacy(window.localStorage.getItem(`${id}_day${String(day)}`));
  } catch {
    return null;
  }
}

/**
 * Writes one legacy day, stamping `updatedAt`, and queues it for the account sync (right away when the day
 * was just finished).
 *
 * @param id - Legacy game id.
 * @param day - Day index.
 * @param record - Record to store.
 * @returns The stamp written, or null when storage refused.
 */
export function writeLegacyDay(
  id: string,
  day: number,
  record: Readonly<LegacyRecord>,
): number | null {
  const updatedAt = Date.now();
  const key = `${id}_day${String(day)}`;
  try {
    const wasFinished = parseLegacy(window.localStorage.getItem(key))?.finished === true;
    window.localStorage.setItem(key, JSON.stringify({ ...record, updatedAt }));
    queuePush(id, day, record.finished === true && !wasFinished);
    return updatedAt;
  } catch {
    return null;
  }
}
