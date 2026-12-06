import type { AnagramDay, AnagramState } from "@/lib/games/anagram";

import { anagramAdapter, anagramResult } from "./anagram-shared";
import type { AnagramLegacyTexts } from "./anagram-shared";
import type { LegacyJson } from "./storage";

const TEXTS: AnagramLegacyTexts = { clean: "⭐ без подсказок", lost: "💀 сдался" };

/**
 * anagramma: days of the original app (`GAME.id` `ruanagram`, ru-anagram-daily `scoring.js`).
 */
export const anagrammaLegacy = anagramAdapter("anagramma", "ruanagram");

/**
 * The result blob the original `onfinish` builds for a finished day (without `ms`).
 *
 * @param state - Finished state.
 * @param _day - The day (unused: the original result needs only the state).
 * @returns `{ won, score, max, marks }`.
 */
export function anagrammaLegacyResult(
  state: Readonly<AnagramState>,
  _day: Readonly<AnagramDay>,
): LegacyJson {
  return anagramResult(state, TEXTS);
}
