/**
 * Active play time of one day, ported from the originals' `platform/timer.js`: it counts only while the tab is
 * visible (`visibilitychange`), so a forgotten open tab does not add time.
 */
export interface PlayTimer {
  /** Starts counting; does nothing when already running. */
  start: () => void;
  /**
   * Stops counting.
   *
   * @returns Total active time in ms.
   */
  stop: () => number;
  /**
   * Reads the time so far.
   *
   * @returns Total active time in ms.
   */
  elapsed: () => number;
  /** Whether the timer counts. */
  running: () => boolean;
  /** Removes the visibility listener. */
  destroy: () => void;
}

function clock(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

function hidden(): boolean {
  return typeof document !== "undefined" && document.hidden;
}

/**
 * Makes a timer that continues from the time saved before.
 *
 * @param initialMs - Time already played on this day.
 * @returns The timer, stopped.
 */
export function makeTimer(initialMs: number): PlayTimer {
  let banked = initialMs;
  let spanStart: number | null = null;
  let isRunning = false;

  const bank = (): void => {
    if (spanStart !== null) {
      banked += clock() - spanStart;
      spanStart = null;
    }
  };
  const onVisibility = (): void => {
    if (hidden()) {
      bank();
    } else if (isRunning && spanStart === null) {
      spanStart = clock();
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
  }

  return {
    destroy: () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    },
    elapsed: () => Math.round(banked + (spanStart === null ? 0 : clock() - spanStart)),
    running: () => isRunning,
    start: () => {
      if (isRunning) {
        return;
      }
      isRunning = true;
      if (!hidden()) {
        spanStart = clock();
      }
    },
    stop: () => {
      bank();
      isRunning = false;
      return Math.round(banked);
    },
  };
}

const SECOND = 1000;
const pad = (value: number): string => String(value).padStart(2, "0");
const MINUTE = 60;
const HOUR = 3600;

/**
 * Formats play time as M:SS, or H:MM:SS for an hour and more (the originals' `fmtTime`).
 *
 * @param ms - Time in ms.
 * @returns Text such as `4:07`.
 */
export function formatPlayTime(ms: number): string {
  const total = Math.round(ms / SECOND);
  const hours = Math.floor(total / HOUR);
  const minutes = Math.floor((total % HOUR) / MINUTE);
  const seconds = total % MINUTE;
  return hours > 0
    ? `${String(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${String(minutes)}:${pad(seconds)}`;
}
