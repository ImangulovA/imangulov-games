import { z } from "zod";

import type { DayRecord, Player, Result } from "@/lib/game/player";

import { readLegacyDays, stampOf, writeLegacyDay } from "./storage";
import type { LegacyRecord } from "./storage";

/** `GAME.id` of the original Которыб (ru-catfishing `app/src/lib/acct.js`). */
export const KOTORYB_LEGACY_ID = "rucatfish";

/**
 * A day as the original Которыб saves it: `{ i, results, guesses, done, live }` plus the sync fields
 * (ru-catfishing `app/src/routes/+page.svelte` `save()`, `app/src/lib/acct.js` `writeDay()`).
 * Results are null | 'win' | 'lose' | 'half'; a skipped article is 'lose' with the guess ''.
 * Guesses are null (no data, days saved before guesses were kept) | '' (skipped) | typed text.
 */
const oldDaySchema = z.looseObject({
  done: z.boolean().optional(),
  elapsedMs: z.number().optional(),
  guesses: z.array(z.string().nullable()).optional(),
  live: z.boolean().optional(),
  results: z.array(z.enum(["win", "lose", "half"]).nullable()),
});

/**
 * Turns an original day into this app's record.
 *
 * @param record - Original record.
 * @returns The record, or null when it cannot be read.
 */
export function kotorybFromLegacy(record: Readonly<LegacyRecord>): DayRecord | null {
  const parsed = oldDaySchema.safeParse(record);
  if (!parsed.success) {
    return null;
  }
  const { results, guesses = [], live = false, elapsedMs } = parsed.data;
  const typed = results.map((_, index) => guesses[index] ?? null);
  const day: DayRecord = {
    guesses: typed.map((guess) => guess ?? ""),
    live,
    results: results.map((result, index): Result | null =>
      result === "lose" && typed[index] === "" ? "skip" : result,
    ),
  };
  if (elapsedMs !== undefined) {
    day.elapsedMs = elapsedMs;
  }
  return day;
}

/**
 * Turns this app's record into the original day, keeping the fields the original stored before.
 *
 * @param day - This app's record.
 * @param previous - The original record stored before, if any.
 * @param now - Current time in ms since epoch.
 * @returns The original record.
 */
export function kotorybToLegacy(
  day: Readonly<DayRecord>,
  previous: Readonly<LegacyRecord> | null,
  now: number,
): LegacyRecord {
  const results = day.results.map((result) => (result === "skip" ? "lose" : result));
  const guesses = day.results.map((result, index) =>
    result === "skip" ? "" : (day.guesses[index] ?? ""),
  );
  const firstOpen = day.results.indexOf(null);
  const finished = firstOpen === -1;
  const finishedAt = previous?.finishedAt ?? null;
  const record: LegacyRecord = {
    ...previous,
    done: finished,
    finished,
    finishedAt: finished ? (finishedAt ?? now) : finishedAt,
    guesses,
    i: finished ? day.results.length : firstOpen,
    live: day.live,
    results,
  };
  if (day.elapsedMs !== undefined) {
    record.elapsedMs = day.elapsedMs;
  }
  return record;
}

function isComplete(day: Readonly<DayRecord>): boolean {
  return day.results.every((result) => result !== null);
}

/**
 * Takes in the original days, under the same rule as the other games (`mergeLegacy`): a day is read
 * when it changed after it was last taken in, and a finished day here is never replaced by an
 * unfinished one.
 *
 * @param player - Player of this app.
 * @param legacy - Original records by day index.
 * @returns Player with the original days merged in.
 */
export function mergeKotorybLegacy(
  player: Readonly<Player>,
  legacy: ReadonlyMap<number, LegacyRecord>,
): Player {
  const days = { ...player.days };
  const seen = { ...player.legacySeen };
  for (const [index, record] of legacy) {
    const key = String(index);
    const stamp = stampOf(record);
    const previous = seen[key];
    if (previous === undefined || stamp > previous) {
      const day = kotorybFromLegacy(record);
      const current = days[key];
      if (day !== null && !(current !== undefined && isComplete(current) && !isComplete(day))) {
        days[key] = day;
      }
      seen[key] = stamp;
    }
  }
  return { ...player, days, legacySeen: seen };
}

/**
 * Reads the original days from this browser.
 *
 * @returns Records by day index.
 */
export function readKotorybLegacy(): Map<number, LegacyRecord> {
  return (
    readLegacyDays([KOTORYB_LEGACY_ID]).get(KOTORYB_LEGACY_ID) ?? new Map<number, LegacyRecord>()
  );
}

/**
 * Writes the days that changed back in the original format, so the old design and the account sync see
 * them.
 *
 * @param next - Player being saved.
 * @param before - Player saved before.
 * @returns Player with the stamps of the days written.
 */
export function writeKotorybBack(next: Readonly<Player>, before: Readonly<Player> | null): Player {
  const legacy = readKotorybLegacy();
  const seen = { ...next.legacySeen };
  for (const [key, day] of Object.entries(next.days)) {
    const old = before?.days[key];
    if (old === undefined || JSON.stringify(old) !== JSON.stringify(day)) {
      const index = Number(key);
      const record = kotorybToLegacy(day, legacy.get(index) ?? null, Date.now());
      const stamp = writeLegacyDay(KOTORYB_LEGACY_ID, index, record);
      if (stamp !== null) {
        seen[key] = stamp;
      }
    }
  }
  return { ...next, legacySeen: seen };
}
