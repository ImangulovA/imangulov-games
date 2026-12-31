import {
  bankOf,
  formatRub,
  KRILLIONER_EDITION,
  KRILLIONER_IT_EDITION,
  MODES,
} from "@/lib/games/krillioner";
import type { Mode, ModeState } from "@/lib/games/krillioner";
import type { Progress } from "@/lib/games/progress";
import type { Lang } from "@/lib/lang";

import { loadModeState } from "./net";

/** Prompts in each mode of every day file (`public/games/krillioner/dayN.json`: 7 rare, 7 common). */
export const PROMPTS_PER_MODE = 7;

/**
 * One day of the game as the hub reads it: started when a mode has a state, finished when every mode of the
 * edition passed its last prompt; the summary is the money of those modes, rare first.
 *
 * @param states - Saved states of the modes (a mode the edition lacks may be left out).
 * @param lang - Language of the money.
 * @param modes - Modes of the edition; both when left out.
 * @returns The hub entry, or null when the day was never opened.
 */
export function hubEntryOf(
  states: Readonly<Partial<Record<Mode, ModeState | null>>>,
  lang: Lang,
  modes: ReadonlyArray<Mode> = MODES,
): Progress["days"][string][string] | null {
  if (modes.every((mode) => (states[mode] ?? null) === null)) {
    return null;
  }
  const finished = modes.every((mode) => (states[mode]?.qi ?? 0) >= PROMPTS_PER_MODE);
  const summary = finished
    ? modes
        .map((mode) => formatRub(bankOf(mode, states[mode]?.answers ?? []), " ", lang))
        .join(" / ")
    : "";
  return { finished, state: null, summary };
}

/**
 * Adds this browser's days of both «Кто хочет стать криллионером?» games (the main one and the IT Edition) to the
 * progress of the other games, so their hub cards, the share text and «Мои игры» read them like any game. The games
 * keep their own keys (`krillioner_<date>_<mode>`, `krillioner-it_<date>_<mode>`), so the days are read fresh and
 * never saved into the shared progress.
 *
 * @param progress - Progress of the other games.
 * @param lang - Language of the money in the summaries.
 * @returns The progress with the games' days.
 */
export function withKrillionerDays(progress: Readonly<Progress>, lang: Lang): Progress {
  const all = { ...progress.days };
  for (const edition of [KRILLIONER_EDITION, KRILLIONER_IT_EDITION]) {
    const days: Progress["days"][string] = {};
    for (let day = 0; day <= edition.lastDay; day += 1) {
      const states = Object.fromEntries(
        edition.modes.map((mode) => [mode, loadModeState(mode, day, edition)]),
      );
      const entry = hubEntryOf(states, lang, edition.modes);
      if (entry !== null) {
        days[String(day)] = entry;
      }
    }
    all[edition.id] = days;
  }
  return { ...progress, days: all };
}
