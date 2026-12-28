import { useEffect, useRef } from "react";
import type { KeyboardEvent, MouseEvent, PointerEvent, ReactElement } from "react";

import { PressPeek, usePeek } from "@/components/games/boards/PressPeek";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { markAt, regionGrid } from "@/lib/games/star-battle";
import type { StarMark } from "@/lib/games/star-battle";
import { cellKey } from "@/lib/games/train-tracks";

import { hintClass, hintLabel } from "./BoardHelp";
import type { CellHints } from "./BoardHelp";

const LONG_PRESS_MS = 450;
const REGION_COLOURS = 10;
// The star of the prototype (`STAR_SVG` in logic-puzzles/star-battle/index.html), on a 24-unit square.
const STAR_POINTS = "12,2.2 14.9,8.6 21.8,9.3 16.6,14 18.1,20.8 12,17.3 5.9,20.8 7.4,14 2.2,9.3 9.1,8.6";

/** How a cell is changed: a tap cycles nothing, star, dot; a right click or long press toggles the dot. */
export type StarInput = "cycle" | "dot";

interface Press {
  /** The cell the press started on. */
  cell: string;
  /** Whether the long press already toggled the dot. */
  fired: boolean;
}

function cellUnder(event: MouseEvent<HTMLDivElement>): string | null {
  const element =
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-row]") ??
    null;
  if (element === null) {
    return null;
  }
  return cellKey(Number(element.dataset["row"]), Number(element.dataset["col"]));
}

function shiftOf(key: string): readonly [number, number] | null {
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

function parse(cell: string): readonly [number, number] {
  const [row, col] = cell.split(",");
  return [Number(row), Number(col)];
}

/**
 * Picks the sides of a cell that stand on a region border, drawn thick as in the prototype.
 *
 * @param region - Region index per cell.
 * @param row - Row.
 * @param col - Column.
 * @returns Modifier classes, one per bordered side.
 */
function borders(region: ReadonlyArray<ReadonlyArray<number>>, row: number, col: number): Array<string> {
  const own = region[row]?.[col];
  const sides: Array<string> = [];
  const differs = (other: number | undefined): boolean => other !== undefined && other !== own;
  if (differs(region[row - 1]?.[col])) {
    sides.push("kr-star--n");
  }
  if (differs(region[row + 1]?.[col])) {
    sides.push("kr-star--s");
  }
  if (differs(region[row]?.[col - 1])) {
    sides.push("kr-star--w");
  }
  if (differs(region[row]?.[col + 1])) {
    sides.push("kr-star--e");
  }
  return sides;
}

/**
 * The board of «Звёздная битва» / Star Battle, shared by the game and its lesson: coloured regions with thick
 * borders, stars and dots, conflicts in red. Input as in the prototype: a tap cycles nothing, star, dot; a right
 * click or a long press toggles the dot. Keyboard: arrows move, Space or Enter cycle, X toggles the dot.
 *
 * @param props - The board and what to do on a change.
 * @param props.regions - One string per row; letters name the regions.
 * @param props.marks - One string per row: `*` star, `x` dot.
 * @param props.bad - Keys of the cells in conflict.
 * @param props.targets - Keys of the cells a lesson asks to mark, highlighted until marked.
 * @param props.locked - Whether the board takes no input.
 * @param props.label - Name of the board.
 * @param props.cellLabel - Name of a cell with its content, for screen readers.
 * @param props.onInput - Called with the cell and the kind of change.
 * @param props.hints - Cells a check found wrong and cells opened by a hint.
 * @returns The board.
 */
export function StarGrid(props: {
  regions: ReadonlyArray<string>;
  marks: ReadonlyArray<string>;
  bad: ReadonlySet<string>;
  targets?: ReadonlySet<string>;
  locked: boolean;
  label: string;
  cellLabel: (row: number, col: number, mark: StarMark, bad: boolean) => string;
  onInput: (row: number, col: number, input: StarInput) => void;
  hints?: CellHints;
}): ReactElement {
  const { regions, marks, bad, targets, locked, label, cellLabel, onInput, hints } = props;
  const grid = useRef<HTMLDivElement>(null);
  const press = useRef<Press | null>(null);
  const touch = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { peek, show } = usePeek();
  const size = regions.length;
  const region = regionGrid(regions);

  const stopTimer = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => stopTimer, []);

  const input = (cell: string, kind: StarInput): void => {
    const [row, col] = parse(cell);
    onInput(row, col, kind);
  };

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    touch.current = event.pointerType !== "mouse";
    const cell = cellUnder(event);
    stopTimer();
    press.current = null;
    if (cell === null || locked || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    const active: Press = { cell, fired: false };
    press.current = active;
    const { clientX, clientY } = event;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (press.current === active) {
        active.fired = true;
        const [row, col] = parse(cell);
        const dotted = markAt(marks, row, col) !== "dot";
        input(cell, "dot");
        show(
          clientX,
          clientY,
          <svg viewBox="0 0 24 24" focusable="false">
            {dotted ? <circle className="kr-star__dot" cx="12" cy="12" r="2.6" /> : null}
          </svg>,
        );
      }
    }, LONG_PRESS_MS);
  };

  const up = (event: PointerEvent<HTMLDivElement>): void => {
    stopTimer();
    const active = press.current;
    press.current = null;
    if (active === null || active.fired || cellUnder(event) !== active.cell) {
      return;
    }
    input(active.cell, "cycle");
  };

  const cancel = (): void => {
    stopTimer();
    press.current = null;
  };

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!locked) {
        onInput(row, col, "cycle");
      }
      return;
    }
    if (["x", "X", "ч", "Ч"].includes(event.key)) {
      event.preventDefault();
      if (!locked) {
        onInput(row, col, "dot");
      }
      return;
    }
    const shift = shiftOf(event.key);
    if (shift !== null) {
      event.preventDefault();
      grid.current
        ?.querySelector<HTMLElement>(
          `[data-row="${String(row + shift[0])}"][data-col="${String(col + shift[1])}"]`,
        )
        ?.focus();
    }
  };

  return (
    <div className="kr-board kr-board--bare" style={cssVars({ "--kr-cols": String(size) })}>
      <div
        ref={grid}
        className="kr-board__grid kr-star__grid"
        role="group"
        aria-label={label}
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => {
          event.preventDefault();
          const cell = cellUnder(event);
          if (touch.current || locked || cell === null) {
            return;
          }
          input(cell, "dot");
        }}
      >
        {Array.from({ length: size * size }, (_, index) => {
          const row = Math.floor(index / size);
          const col = index % size;
          const id = cellKey(row, col);
          const mark = markAt(marks, row, col);
          const wrong = bad.has(id);
          const colour = (region[row]?.[col] ?? 0) % REGION_COLOURS;
          return (
            <button
              key={id}
              type="button"
              className={cx(
                "kr-cell kr-star",
                `kr-star--r${String(colour)}`,
                ...borders(region, row, col),
                wrong && "kr-star--bad",
                targets?.has(id) === true && "kr-star--target",
                hintClass(hints, id),
              )}
              data-row={row}
              data-col={col}
              aria-label={`${cellLabel(row + 1, col + 1, mark, wrong)}${hintLabel(hints, id)}`}
              aria-disabled={locked}
              onKeyDown={(event) => {
                key(event, row, col);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                {mark === "star" ? <polygon className="kr-star__star" points={STAR_POINTS} /> : null}
                {mark === "dot" ? <circle className="kr-star__dot" cx="12" cy="12" r="2.6" /> : null}
              </svg>
            </button>
          );
        })}
      </div>
      <PressPeek peek={peek} />
    </div>
  );
}
