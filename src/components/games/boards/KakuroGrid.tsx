import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { kakuroKey } from "@/lib/games/kakuro";
import type { KakuroCells } from "@/lib/games/kakuro";

import { hintClass, hintLabel } from "./BoardHelp";
import type { CellHints } from "./BoardHelp";
import type { KakuroWords } from "./words";

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** What a Kakuro grid shows. */
export interface KakuroGridProps {
  cells: KakuroCells;
  vals: ReadonlyArray<ReadonlyArray<number>>;
  marks: ReadonlyArray<ReadonlyArray<string>>;
  /** Selected cell, or null. */
  selected: readonly [number, number] | null;
  /** Keys of the cells in conflict. */
  bad: ReadonlySet<string>;
  /** Keys of printed digits. */
  given?: ReadonlySet<string>;
  /** Keys of the cells filled during a lesson trial. */
  probe?: ReadonlySet<string>;
  /** Highlighted cell of a lesson, or null. */
  target?: readonly [number, number] | null;
  /** Key of a cell that flashes after a wrong digit, with a counter so the same cell flashes again. */
  flash?: { key: string; count: number } | null;
  /** Whether the cells are locked. */
  locked: boolean;
  words: KakuroWords;
  onSelect?: (row: number, col: number) => void;
  /** Cells a check found wrong and cells opened by a hint. */
  hints?: CellHints;
}

function cellLabel(props: KakuroGridProps, row: number, col: number): string {
  const { words } = props;
  const key = kakuroKey(row, col);
  const value = props.vals[row]?.[col] ?? 0;
  const marks = props.marks[row]?.[col] ?? "";
  let content = words.empty;
  if (value !== 0) {
    content = String(value);
  } else if (marks !== "") {
    content = words.marks(marks);
  }
  const given = props.given?.has(key) === true ? words.given : "";
  const bad = props.bad.has(key) ? words.conflict : "";
  return `${words.cell(row + 1, col + 1, content)}${given}${bad}${hintLabel(props.hints, key)}`;
}

/**
 * A Kakuro grid: clue cells with their sums, white cells with digits or pencil marks.
 *
 * @param props - Grid props.
 * @returns The grid.
 */
export function KakuroGrid(props: KakuroGridProps): ReactElement {
  const { cells, vals, marks, selected, bad, locked, words, onSelect } = props;
  const cols = cells[0]?.length ?? 0;
  const flashed = useRef<HTMLDivElement>(null);
  const flashKey = props.flash?.key ?? null;
  const flashCount = props.flash?.count ?? 0;

  useEffect(() => {
    if (flashKey === null || flashCount === 0) {
      return;
    }
    const node = flashed.current?.querySelector<HTMLElement>(`[data-key="${flashKey}"]`) ?? null;
    if (node !== null) {
      node.classList.remove("kr-kcell--flash");
      // Reading the width restarts the animation for a repeated flash.
      node.getBoundingClientRect();
      node.classList.add("kr-kcell--flash");
    }
  }, [flashKey, flashCount]);

  return (
    <div className="kr-board kr-kakuro" style={cssVars({ "--kr-cols": cols })}>
      <div
        ref={flashed}
        className="kr-board__grid"
        role="group"
        aria-label={words.field(cells.length, cols)}
      >
        {cells.map((line, row) =>
          line.map((cell, col) => {
            const key = kakuroKey(row, col);
            if (cell === null) {
              return (
                <div
                  key={key}
                  className="kr-kcell kr-kcell--black"
                  aria-label={words.black}
                  role="img"
                />
              );
            }
            if (cell !== 0) {
              return (
                <div
                  key={key}
                  className="kr-kcell kr-kcell--clue"
                  role="img"
                  aria-label={words.clue(cell.right, cell.down)}
                >
                  {cell.right === null ? null : (
                    <span className="kr-kcell__right">{cell.right}</span>
                  )}
                  {cell.down === null ? null : <span className="kr-kcell__down">{cell.down}</span>}
                </div>
              );
            }
            const value = vals[row]?.[col] ?? 0;
            const notes = marks[row]?.[col] ?? "";
            const isSelected = selected !== null && selected[0] === row && selected[1] === col;
            const isTarget =
              props.target !== undefined &&
              props.target !== null &&
              props.target[0] === row &&
              props.target[1] === col;
            return (
              <button
                key={key}
                type="button"
                data-key={key}
                className={cx(
                  "kr-kcell kr-kcell--white",
                  isSelected && "kr-kcell--selected",
                  isTarget && "kr-kcell--target",
                  bad.has(key) && "kr-kcell--bad",
                  props.given?.has(key) === true && "kr-kcell--given",
                  props.probe?.has(key) === true && "kr-kcell--probe",
                  hintClass(props.hints, key),
                )}
                aria-label={cellLabel(props, row, col)}
                aria-pressed={isSelected}
                disabled={locked}
                onClick={() => {
                  onSelect?.(row, col);
                }}
              >
                {value === 0 ? (
                  <span className="kr-kcell__marks" aria-hidden="true">
                    {DIGITS.map((digit) => (
                      <span key={digit}>{notes.includes(String(digit)) ? digit : ""}</span>
                    ))}
                  </span>
                ) : (
                  <span aria-hidden="true">{value}</span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

/** What the digit pad offers. */
export interface DigitPadProps {
  words: KakuroWords;
  onDigit: (digit: number) => void;
  /** Clears the selected cell; no button when missing. */
  onErase?: () => void;
  /** Whether the pencil is on; no button when missing. */
  pencil?: boolean;
  onPencil?: () => void;
  disabled?: boolean;
  /** A key for the tenth slot of the pad, such as the lesson's «Подсказка». */
  extra?: ReactElement;
}

/**
 * The on-screen digit pad: 1-9, and in the game «Стереть» and the «Карандаш» toggle, as in the sandbox.
 *
 * @param props - Pad props.
 * @returns The pad.
 */
export function DigitPad(props: DigitPadProps): ReactElement {
  const { words, onDigit, onErase, pencil, onPencil, disabled = false, extra } = props;
  return (
    <div className="kr-pad" role="group" aria-label={words.pad}>
      <div className="kr-pad__digits">
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            className={cx("kr-pad__key", pencil === true && "kr-pad__key--pencil")}
            disabled={disabled}
            onClick={() => {
              onDigit(digit);
            }}
          >
            {digit}
          </button>
        ))}
        {extra}
      </div>
      {onErase === undefined && onPencil === undefined ? null : (
        <div className="kr-row">
          {onErase === undefined ? null : (
            <Button variant="secondary" disabled={disabled} onClick={onErase}>
              {words.erase}
            </Button>
          )}
          {onPencil === undefined ? null : (
            <Button
              variant="secondary"
              aria-pressed={pencil === true}
              className={cx(pencil === true && "kr-solid")}
              disabled={disabled}
              onClick={onPencil}
            >
              {words.pencil}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Tells whether a key press belongs to a text field, a dialog or a shortcut, so the board leaves it alone.
 *
 * @param event - The key press.
 * @returns True when the board must not act on it.
 */
export function keyIsElsewhere(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return true;
  }
  const busy =
    document.activeElement?.closest(
      "input, textarea, select, [contenteditable], dialog, [role=dialog]",
    ) ?? null;
  return busy !== null;
}
