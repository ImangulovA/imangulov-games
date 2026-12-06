import type { AnagramDay, AnagramState } from "@/lib/games/anagram";

import { anagramAdapter, anagramResult } from "./anagram-shared";
import type { AnagramLegacyTexts } from "./anagram-shared";
import type { LegacyJson } from "./storage";

const TEXTS: AnagramLegacyTexts = { clean: "⭐", lost: "💀" };

/**
 * anagram-daily: days of the original app (`GAME.id` `anagram`, anagram-daily `scoring.js`).
 */
export const anagramDailyLegacy = anagramAdapter("anagram-daily", "anagram");

/**
 * The result blob the original `onfinish` builds for a finished day (without `ms`).
 *
 * @param state - Finished state.
 * @param _day - The day (unused: the original result needs only the state).
 * @returns `{ won, score, max, marks }`.
 */
export function anagramDailyLegacyResult(
  state: Readonly<AnagramState>,
  _day: Readonly<AnagramDay>,
): LegacyJson {
  return anagramResult(state, TEXTS);
}
