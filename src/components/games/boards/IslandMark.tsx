import type { ReactElement } from "react";

import type { NurikabeMark } from "@/lib/games/nurikabe";

/**
 * What a Nurikabe cell draws, shared by the game and its lesson: a number, a wall (the cell turns black through
 * its class) or a dot for a cell kept white.
 *
 * @param props - The cell's number, if it has one, and its mark.
 * @returns The picture inside the cell.
 */
export function IslandMark(props: { clue: number | null; mark: NurikabeMark }): ReactElement {
  const { clue, mark } = props;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {clue === null ? null : (
        <text className="kr-island__clue" x="50" y="54" textAnchor="middle" dominantBaseline="middle">
          {clue}
        </text>
      )}
      {clue === null && mark === "dot" ? <circle className="kr-island__dot" cx="50" cy="50" r="9" /> : null}
    </svg>
  );
}
