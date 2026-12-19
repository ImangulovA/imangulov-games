import type { ReactElement } from "react";

/**
 * Draws one Troix symbol as the sandbox does (24-unit strokes): X as a cross, O as a ring, I as a serif bar; nothing
 * for an empty cell.
 *
 * @param props - The symbol, `.` for none.
 * @returns The picture, hidden from screen readers (the cell's label names the symbol).
 */
export function TroixGlyph(props: { mark: string }): ReactElement | null {
  const { mark } = props;
  if (mark !== "X" && mark !== "O" && mark !== "I") {
    return null;
  }
  return (
    <svg
      className={`kr-troix kr-troix--${mark.toLowerCase()}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {mark === "X" ? <path d="M5 5L19 19M19 5L5 19" /> : null}
      {mark === "O" ? <circle cx="12" cy="12" r="7.5" /> : null}
      {mark === "I" ? <path d="M12 4.5V19.5M8 4.5H16M8 19.5H16" /> : null}
    </svg>
  );
}
