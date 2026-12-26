import type { ReactElement } from "react";
import { createPortal } from "react-dom";

import { cx } from "@/design-system/reading-room/cx";
import type { TroixCell } from "@/lib/games/troix";

import { TroixGlyph } from "./TroixGlyph";

/** The symbols the picker offers, left to right. */
export const PICK_MARKS = ["X", "O", "I"] as const;

/** Side of one option, px. */
const SIZE = 56;
/** Space between options, px. */
const GAP = 6;
/** Padding inside the picker, px. */
const PAD = 6;
/** Space between the cell's top edge and the picker, px. */
const LIFT = 10;
/** Smallest distance from the screen edge, px. */
const EDGE = 8;

/** An open picker over one cell. */
export interface Pick {
  row: number;
  col: number;
  /** Top-left corner of the picker on screen, px. */
  left: number;
  top: number;
  /** Top edge of the pressed cell on screen: the finger has to go above it to pick a symbol. */
  cellTop: number;
  /** Index in PICK_MARKS under the finger, or null while the finger stays on the cell. */
  hover: number | null;
  /** What the cell holds now. */
  current: TroixCell;
}

/**
 * Places a picker right above a pressed cell, its middle option over the finger, kept inside the screen.
 *
 * @param row - Row of the cell.
 * @param col - Column of the cell.
 * @param rect - The cell's box on screen.
 * @param current - What the cell holds now.
 * @returns The open picker, nothing under the finger yet.
 */
export function openPick(row: number, col: number, rect: DOMRect, current: TroixCell): Pick {
  const width = PICK_MARKS.length * SIZE + (PICK_MARKS.length - 1) * GAP + 2 * PAD;
  const height = SIZE + 2 * PAD;
  const centre = rect.left + rect.width / 2;
  const right = document.documentElement.clientWidth - width - EDGE;
  const left = Math.min(Math.max(centre - width / 2, EDGE), Math.max(EDGE, right));
  const top = Math.max(EDGE, rect.top - LIFT - height);
  return { cellTop: rect.top, col, current, hover: null, left, row, top };
}

/**
 * Finds the option the finger points at: none while it stays on the cell or below it; above the cell, the option
 * nearest across, so a sloppy slide still lands.
 *
 * @param pick - The open picker.
 * @param x - Finger position on screen, px.
 * @param y - Finger position on screen, px.
 * @returns Index in PICK_MARKS, or null.
 */
export function hoverAt(pick: Pick, x: number, y: number): number | null {
  if (y >= pick.cellTop) {
    return null;
  }
  let best = 0;
  let distance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < PICK_MARKS.length; index += 1) {
    const centre = pick.left + PAD + SIZE / 2 + index * (SIZE + GAP);
    const away = Math.abs(x - centre);
    if (away < distance) {
      best = index;
      distance = away;
    }
  }
  return best;
}

/**
 * X, O and I shown right above a held cell: the player slides the finger to one and lets go, as on a phone keyboard
 * with its accented letters. The keyboard has its own keys, so the picker is hidden from screen readers.
 *
 * @param props - The open picker, or null.
 * @param props.pick - The open picker, or null.
 * @returns The picker over the page, or nothing.
 */
export function TroixPicker(props: { pick: Pick | null }): ReactElement | null {
  const { pick } = props;
  if (pick === null) {
    return null;
  }
  return createPortal(
    <div className="kr-pick" style={{ left: pick.left, top: pick.top }} aria-hidden="true">
      {PICK_MARKS.map((mark, index) => (
        <span
          key={mark}
          className={cx(
            "kr-pick__opt",
            pick.current === mark && "kr-pick__opt--current",
            pick.hover === index && "kr-pick__opt--hover",
          )}
        >
          <TroixGlyph mark={mark} />
        </span>
      ))}
    </div>,
    document.body,
  );
}
