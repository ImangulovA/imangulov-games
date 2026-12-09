import { isFinished } from "./player";
import type { DayRecord } from "./player";
import type { PlayTimer } from "./timer";

/**
 * Play time to save with a Которыб answer, by the rule of the other games (`elapsedOf` in use-game-day.ts): a day
 * finished before keeps its time; otherwise the timer starts at the first answer and stops at the last one.
 *
 * @param before - The day as saved before this answer, or null.
 * @param timer - The day's timer, or null before it is made.
 * @param finishing - Whether this answer finishes the day.
 * @returns Time to save, or the saved time (possibly none) when the timer has no say.
 */
export function kotorybElapsed(
  before: Readonly<DayRecord> | null,
  timer: PlayTimer | null,
  finishing: boolean,
): number | undefined {
  if (isFinished(before) || timer === null) {
    return before?.elapsedMs;
  }
  timer.start();
  return finishing ? timer.stop() : timer.elapsed();
}
