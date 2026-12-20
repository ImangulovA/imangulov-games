import type { ReactElement } from "react";

import hold from "@/assets/krillioner/shrimp-hold.webp";
import joy from "@/assets/krillioner/shrimp-joy.webp";
import meh from "@/assets/krillioner/shrimp-meh.webp";
import shock from "@/assets/krillioner/shrimp-shock.webp";
import think from "@/assets/krillioner/shrimp-think.webp";
import type { Pose } from "@/lib/games/krillioner";

/** Picture of each pose of the shrimp; all share one seat (Tanya's art, 2026-12-20). */
export const SHRIMP: Readonly<Record<Pose, string>> = { hold, joy, meh, shock, think };

const POSES: ReadonlyArray<Pose> = ["think", "joy", "meh", "shock", "hold"];
const WHEELS = [
  { x: 70, y: 532 },
  { x: 135, y: 546 },
  { x: 200, y: 550 },
  { x: 265, y: 546 },
  { x: 330, y: 532 },
];
const RAYS = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];

/** What the wheels do: stand, roll along, or spin in place with smoke. */
export type Wheels = "still" | "roll" | "spin";

export interface ChairProps {
  /** Pose of the shrimp. */
  pose: Pose;
  /** What the wheels do. */
  wheels: Wheels;
  /** Whether speed lines surround the chair. */
  fast: boolean;
}

/**
 * The studio chair on castors with the shrimp in it, on the 400 x 560 canvas of the art brief: the castors stand on
 * the bottom edge, at the centre. Ported from Tanya's demo in ru-catfishing (`lovable-preview`, commit e16e478).
 *
 * @param props - Chair props.
 * @returns The chair as an SVG group.
 */
export function Chair(props: Readonly<ChairProps>): ReactElement {
  const { pose, wheels, fast } = props;
  return (
    <g className="kr-krill-chair__art" data-wheels={wheels}>
      <g className="kr-krill-speed" data-on={fast}>
        {RAYS.map((angle) => (
          <line
            key={angle}
            x1="200"
            y1="-10"
            x2="200"
            y2="-110"
            transform={`rotate(${String(angle)} 200 300)`}
          />
        ))}
      </g>
      <g className="kr-krill-smoke">
        <circle cx="90" cy="530" r="26" />
        <circle cx="200" cy="545" r="30" />
        <circle cx="310" cy="530" r="26" />
      </g>
      <rect className="kr-krill-pad" x="112" y="196" width="176" height="124" rx="26" />
      <rect className="kr-krill-metal" x="188" y="332" width="24" height="176" />
      <ellipse className="kr-krill-ring" cx="200" cy="432" rx="74" ry="16" />
      <g>
        {WHEELS.map(({ x, y }) => (
          <g key={x}>
            <line className="kr-krill-leg" x1="200" y1="504" x2={x} y2={y - 14} />
            <g className="kr-krill-wheel">
              <circle cx={x} cy={y} r="13" />
              <line x1={x - 13} y1={y} x2={x + 13} y2={y} />
            </g>
          </g>
        ))}
      </g>
      <rect className="kr-krill-pad" x="96" y="306" width="208" height="34" rx="17" />
      {POSES.map((name) => (
        <image
          key={name}
          className="kr-krill-shrimp"
          data-on={name === pose}
          href={SHRIMP[name]}
          x="18"
          y="34"
          width="384"
          height="366"
        />
      ))}
      <rect className="kr-krill-pad" x="78" y="262" width="34" height="62" rx="12" />
      <rect className="kr-krill-pad" x="288" y="262" width="34" height="62" rx="12" />
    </g>
  );
}
