import { useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement } from "react";

import { PressPeek, usePeek } from "@/components/games/boards/PressPeek";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { akariView, clueAt, isWhite } from "@/lib/games/akari";
import type { AkariGrid, ClueStatus } from "@/lib/games/akari";
import { cellKey } from "@/lib/games/train-tracks";

import { hintClass, hintLabel } from "./BoardHelp";
import type { CellHints } from "./BoardHelp";

const LONG_PRESS_MS = 450;

/** Words the field reads out for screen readers. */
export interface AkariFieldWords {
  /** Name of the field. */
  field: (rows: number, cols: number) => string;
  /** One cell: position and content. */
  cell: (row: number, col: number, content: string) => string;
  /** Content of a white cell. */
  white: { bulb: string; dot: string; empty: string; lit: string; conflict: string };
  /** Content of a black cell, with its number and how it stands. */
  black: (clue: number | null, status: ClueStatus | null) => string;
}

function step(key: string): readonly [number, number] | null {
  switch (key) {
    case "ArrowDown": {
      return [1, 0];
    }
    case "ArrowUp": {
      return [-1, 0];
    }
    case "ArrowLeft": {
      return [0, -1];
    }
    case "ArrowRight": {
      return [0, 1];
    }
    default: {
      return null;
    }
  }
}

/**
 * The Akari field: black cells with their numbers, white cells with light, bulbs and dots. Automatic dots around a
 * reached number are drawn from the bulbs, never stored.
 *
 * @param props - The field, the marks and what a tap does.
 * @returns The board.
 */
export function AkariField(props: {
  grid: AkariGrid;
  bulbs: ReadonlyArray<string>;
  dots: ReadonlyArray<string>;
  words: AkariFieldWords;
  /** Hides broken rules (bulbs that light each other, numbers with too many bulbs): the lesson shows them only after a check. */
  quiet?: boolean;
  disabled?: boolean;
  onTap: (key: string) => void;
  onDot: (key: string) => void;
  /** Cells a check found wrong and cells opened by a hint. */
  hints?: CellHints;
}): ReactElement {
  const { grid, bulbs, dots, words, quiet = false, disabled = false, onTap, onDot, hints } = props;
  const box = useRef<HTMLDivElement>(null);
  // A long press on a touch screen puts a dot, as in Star Battle: Safari on iPhone sends no context menu for it.
  const touch = useRef(false);
  const fired = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { peek, show } = usePeek();
  const stopTimer = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  useEffect(() => stopTimer, []);
  const down = (event: PointerEvent<HTMLButtonElement>, id: string): void => {
    touch.current = event.pointerType !== "mouse";
    fired.current = null;
    stopTimer();
    if (!touch.current || disabled) {
      return;
    }
    const { clientX, clientY } = event;
    const dotted = !dots.includes(id);
    timer.current = setTimeout(() => {
      timer.current = null;
      fired.current = id;
      onDot(id);
      show(
        clientX,
        clientY,
        <svg viewBox="0 0 100 100" focusable="false">
          {dotted ? <circle className="kr-akari__dot" cx="50" cy="50" r="8" /> : null}
        </svg>,
      );
    }, LONG_PRESS_MS);
  };
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const view = akariView(grid, bulbs, dots);

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    const id = cellKey(row, col);
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onTap(id);
      return;
    }
    if (event.key === "x" || event.key === "X" || event.key === ".") {
      event.preventDefault();
      onDot(id);
      return;
    }
    const shift = step(event.key);
    if (shift === null) {
      return;
    }
    event.preventDefault();
    let [r, c] = [row + shift[0], col + shift[1]];
    while (r >= 0 && c >= 0 && r < rows && c < cols && !isWhite(grid, r, c)) {
      r += shift[0];
      c += shift[1];
    }
    box.current
      ?.querySelector<HTMLElement>(`[data-row="${String(r)}"][data-col="${String(c)}"]`)
      ?.focus();
  };

  return (
    <div className="kr-board kr-board--akari" style={cssVars({ "--kr-cols": String(cols) })}>
      <div
        ref={box}
        className="kr-board__grid kr-akari"
        role="group"
        aria-label={words.field(rows, cols)}
        onContextMenu={(event) => {
          event.preventDefault();
        }}
      >
        {Array.from({ length: rows * cols }, (_, index) => {
          const row = Math.floor(index / cols);
          const col = index % cols;
          const id = cellKey(row, col);
          if (!isWhite(grid, row, col)) {
            const clue = clueAt(grid, row, col);
            const shown = view.clues.get(id)?.status ?? null;
            const status = quiet && shown === "bad" ? "open" : shown;
            return (
              <span
                key={id}
                role="img"
                className={cx("kr-akari__black", status !== null && `kr-akari__black--${status}`)}
                aria-label={words.cell(row + 1, col + 1, words.black(clue, status))}
              >
                {clue === null ? null : (
                  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <text x="50" y="52" textAnchor="middle" dominantBaseline="middle">
                      {clue}
                    </text>
                  </svg>
                )}
              </span>
            );
          }
          const bulb = bulbs.includes(id);
          const dot = !bulb && (dots.includes(id) || view.auto.has(id));
          const conflict = !quiet && view.conflict.has(id);
          const lit = view.lit.has(id);
          let content = words.white.empty;
          if (bulb) {
            content = conflict ? `${words.white.bulb}, ${words.white.conflict}` : words.white.bulb;
          } else if (dot) {
            content = words.white.dot;
          }
          if (lit && !bulb) {
            content = `${content}, ${words.white.lit}`;
          }
          return (
            <button
              key={id}
              type="button"
              className={cx(
                "kr-cell kr-akari__cell",
                lit && "kr-akari__cell--lit",
                conflict && "kr-akari__cell--conflict",
                hintClass(hints, id),
              )}
              data-row={row}
              data-col={col}
              aria-label={words.cell(row + 1, col + 1, `${content}${hintLabel(hints, id)}`)}
              aria-disabled={disabled}
              onPointerDown={(event) => {
                down(event, id);
              }}
              onPointerUp={stopTimer}
              onPointerLeave={stopTimer}
              onPointerCancel={stopTimer}
              onClick={() => {
                if (fired.current === id) {
                  fired.current = null;
                  return;
                }
                if (!disabled) {
                  onTap(id);
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                if (!disabled && !touch.current) {
                  onDot(id);
                }
              }}
              onKeyDown={(event) => {
                if (!disabled) {
                  key(event, row, col);
                }
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {bulb ? <circle className="kr-akari__bulb" cx="50" cy="50" r="30" /> : null}
                {dot ? <circle className="kr-akari__dot" cx="50" cy="50" r="8" /> : null}
              </svg>
            </button>
          );
        })}
      </div>
      <PressPeek peek={peek} />
    </div>
  );
}
