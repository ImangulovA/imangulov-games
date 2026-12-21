import {
  bankOf,
  formatRub,
  KRILLIONER_ID,
  KRILLIONER_LAST_DAY,
  MODES,
} from "@/lib/games/krillioner";
import type { Mode, ModeState } from "@/lib/games/krillioner";
import type { Progress } from "@/lib/games/progress";
import type { Lang } from "@/lib/lang";

import { loadModeState } from "./net";

/** Prompts in each mode of every day file (`public/games/krillioner/dayN.json`: 7 rare, 7 common). */
export const PROMPTS_PER_MODE = 7;

/**
 * One day of the game as the hub reads it: started when a mode has a state, finished when both modes passed their
 * last prompt; the summary is the money of both modes, rare first.
 *
 * @param states - Saved states of both modes.
 * @param lang - Language of the money.
 * @returns The hub entry, or null when the day was never opened.
 */
export function hubEntryOf(
  states: Readonly<Record<Mode, ModeState | null>>,
  lang: Lang,
): Progress["days"][string][string] | null {
  if (MODES.every((mode) => states[mode] === null)) {
    return null;
  }
  const finished = MODES.every((mode) => (states[mode]?.qi ?? 0) >= PROMPTS_PER_MODE);
  const summary = finished
    ? MODES.map((mode) => formatRub(bankOf(mode, states[mode]?.answers ?? []), " ", lang)).join(
        " / ",
      )
    : "";
  return { finished, state: null, summary };
}

/**
 * Adds this browser's days of «Кто хочет стать криллионером?» to the progress of the other games, so its hub card,
 * the share text and «Мои игры» read it like any game. The game keeps its own keys (`krillioner_<date>_<mode>`), so
 * the days are read fresh and never saved into the shared progress.
 *
 * @param progress - Progress of the other games.
 * @param lang - Language of the money in the summaries.
 * @returns The progress with the game's days.
 */
export function withKrillionerDays(progress: Readonly<Progress>, lang: Lang): Progress {
  const days: Progress["days"][string] = {};
  for (let day = 0; day <= KRILLIONER_LAST_DAY; day += 1) {
    const states = {
      common: loadModeState("common", day),
      rare: loadModeState("rare", day),
    };
    const entry = hubEntryOf(states, lang);
    if (entry !== null) {
      days[String(day)] = entry;
    }
  }
  return { ...progress, days: { ...progress.days, [KRILLIONER_ID]: days } };
}
