import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";

/** How long a press must last to put a dot instead of cycling the mark. */
const LONG_PRESS_MS = 450;

/** Pointer handlers of one Nurikabe cell. */
export interface IslandPress {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
}

interface Press {
  cell: string;
  element: HTMLElement;
}

/**
 * The sandbox's input for Nurikabe cells, shared by the game and its lesson: a tap cycles the mark; the right
 * button puts or clears a dot at once, and so does a long press, its equivalent on a phone.
 *
 * @param onTap - Called with the cell, whether only a dot is wanted, and the cell's element.
 * @param off - Whether the board takes no input.
 * @returns A function giving the handlers of a cell.
 */
export function useIslandPress(
  onTap: (cell: string, dotOnly: boolean, element: HTMLElement) => void,
  off: boolean,
): (cell: string) => IslandPress {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const press = useRef<Press | null>(null);

  const stop = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => stop, []);

  const drop = (): void => {
    stop();
    press.current = null;
  };

  return (cell) => ({
    onPointerCancel: drop,
    onPointerDown: (event) => {
      if (off || (event.button !== 0 && event.button !== 2)) {
        return;
      }
      stop();
      const element = event.currentTarget;
      if (event.button === 2) {
        press.current = null;
        onTap(cell, true, element);
        return;
      }
      const active: Press = { cell, element };
      press.current = active;
      timer.current = setTimeout(() => {
        timer.current = null;
        if (press.current === active) {
          press.current = null;
          onTap(cell, true, element);
        }
      }, LONG_PRESS_MS);
    },
    onPointerLeave: drop,
    onPointerUp: () => {
      stop();
      const active = press.current;
      press.current = null;
      if (active !== null && active.cell === cell) {
        onTap(cell, false, active.element);
      }
    },
  });
}
