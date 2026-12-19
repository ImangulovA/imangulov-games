import { useRef, useState } from "react";
import type { KeyboardEvent, ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { akariView, clueAt, isWhite } from "@/lib/games/akari";
import type { AkariGrid, ClueStatus } from "@/lib/games/akari";
import { mascotPose } from "@/lib/games/mascot-store";
import { cellKey } from "@/lib/games/train-tracks";
import type { AkariTask } from "@/lib/tutorial";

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
  /** Cell framed by the lesson. */
  framed?: string | null;
  disabled?: boolean;
  onTap: (key: string) => void;
  onDot: (key: string) => void;
}): ReactElement {
  const { grid, bulbs, dots, words, framed = null, disabled = false, onTap, onDot } = props;
  const box = useRef<HTMLDivElement>(null);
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
            const status = view.clues.get(id)?.status ?? null;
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
          const conflict = view.conflict.has(id);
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
                framed === id && "kr-akari__cell--framed",
              )}
              data-row={row}
              data-col={col}
              aria-label={words.cell(row + 1, col + 1, content)}
              aria-disabled={disabled}
              onClick={() => {
                if (!disabled) {
                  onTap(id);
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                if (!disabled) {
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
    </div>
  );
}

/**
 * A guided Akari board of the lesson, as the sandbox tutorial: the next cell is framed, a tap on it makes the move
 * and shows why; a tap elsewhere only changes the mascot's pose and says which cell is needed.
 *
 * @param props - The task, the words of the field and what to do when every move is made.
 * @returns The board and the line under it.
 */
export function AkariLesson(props: {
  task: AkariTask;
  words: AkariFieldWords;
  /** Said when a tap misses the framed cell. */
  bad: string;
  locked: boolean;
  onDone: () => void;
}): ReactElement {
  const { task, words, bad, locked, onDone } = props;
  const [made, setMade] = useState(0);
  const [line, setLine] = useState("");
  const done = task.moves.slice(0, made);
  const bulbs = done.flatMap((move) => (move.mark === "bulb" ? [cellKey(move.row, move.col)] : []));
  const dots = done.flatMap((move) => (move.mark === "dot" ? [cellKey(move.row, move.col)] : []));
  const next = locked ? undefined : task.moves[made];
  const framed = next === undefined ? null : cellKey(next.row, next.col);

  const tap = (id: string): void => {
    if (next === undefined) {
      return;
    }
    if (id !== framed) {
      setLine(bad);
      mascotPose("bad");
      return;
    }
    const count = made + 1;
    setMade(count);
    setLine(next.why);
    mascotPose("good");
    if (count >= task.moves.length) {
      onDone();
    }
  };

  return (
    <div className="kr-stack">
      <AkariField
        grid={task.grid}
        bulbs={bulbs}
        dots={dots}
        words={words}
        framed={framed}
        disabled={locked}
        onTap={tap}
        onDot={tap}
      />
      {locked ? null : (
        <p className="pb-body" aria-live="polite">
          {line === "" && next !== undefined ? task.hint[next.mark] : line}
        </p>
      )}
    </div>
  );
}
