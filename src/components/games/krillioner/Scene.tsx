import type { ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";

/** Colour of the game: the blue of the studio. */
export const GAME_COLOR = "var(--pb-game-kuda-letim)";
/** Colour tokens of stages 1..7, ever brighter (the band of the scene and the columns of the picture). */
export const STAGE_TOKENS: ReadonlyArray<string> = [
  "--pb-game-kuda-letim",
  "--pb-game-battleships",
  "--pb-game-train-tracks",
  "--pb-game-kakuro",
  "--pb-game-akari",
  "--pb-game-akrosstih",
  "--pb-game-anagramma",
];
/** Marks on the road: the studio and one per prompt. */
const MARKS = 8;
/** Size of the chair at each mark, as a share of its size in the studio (DESIGN § 4.2). */
const SCALES: ReadonlyArray<number> = [1, 0.8, 0.64, 0.5, 0.4, 0.32, 0.24, 0.18];
const FIRST = 10;
const SPAN = 80;
/** Highest lift of a jump, px, at the top step. */
const LIFT = 36;

/**
 * Size of the chair at a position between two marks.
 *
 * @param at - Position on the road, 0..7.
 * @returns Scale.
 */
function scaleAt(at: number): number {
  const low = Math.max(0, Math.min(MARKS - 1, Math.floor(at)));
  const high = Math.min(MARKS - 1, low + 1);
  const part = at - low;
  return (SCALES[low] ?? 1) * (1 - part) + (SCALES[high] ?? 1) * part;
}

/**
 * The player's office chair, side view, in the text colour.
 *
 * @returns The picture.
 */
function Chair(): ReactElement {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" focusable="false">
      <path d="M14 6 h20 a6 6 0 0 1 6 6 v24 h-26 z" className="kr-krill-scene__fill" />
      <rect x="10" y="38" width="40" height="9" rx="4" className="kr-krill-scene__fill" />
      <rect x="28" y="47" width="5" height="17" />
      <path d="M12 66 h38" className="kr-krill-scene__line" />
      <circle cx="14" cy="72" r="4" />
      <circle cx="31" cy="72" r="4" />
      <circle cx="48" cy="72" r="4" />
    </svg>
  );
}

/**
 * The road of the day (DESIGN § 4, simplified): a band in the colour of the stage, marks for the studio and the seven
 * prompts, and the chair that rides forward, smaller with distance, and jumps higher for a higher step.
 *
 * @param props - Where the chair is.
 * @param props.stage - Colour stage: 0 the studio, N with prompt N.
 * @param props.at - Position of the chair on the road, 0..7, fractions between marks.
 * @param props.jump - Length of the last jump, 0.3..1, or null when the chair stands.
 * @returns The scene.
 */
export function Scene(props: { stage: number; at: number; jump: number | null }): ReactElement {
  const { stage, at, jump } = props;
  return (
    <div className="kr-krill-scene" data-stage={String(stage)} aria-hidden="true">
      <div className="kr-krill-scene__road">
        {Array.from({ length: MARKS }, (_, index) => (
          <span
            key={index}
            className={cx(
              "kr-krill-scene__mark",
              index <= Math.floor(at) && "kr-krill-scene__mark--passed",
            )}
            style={cssVars({ "--kr-x": `${String(FIRST + (index * SPAN) / (MARKS - 1))}%` })}
          />
        ))}
      </div>
      <div
        className="kr-krill-scene__chair"
        style={cssVars({
          "--kr-lift": `${String(Math.round((jump ?? 0) * LIFT))}px`,
          "--kr-scale": String(scaleAt(at)),
          "--kr-x": `${String(FIRST + (at * SPAN) / (MARKS - 1))}%`,
        })}
      >
        <div
          key={jump === null ? "stand" : `jump-${String(at)}`}
          className={cx("kr-krill-scene__hop", jump !== null && "kr-krill-scene__hop--jump")}
        >
          <Chair />
        </div>
      </div>
    </div>
  );
}
