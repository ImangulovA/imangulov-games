import type { ReactElement } from "react";

import desk from "@/assets/krillioner/animated-zone-0-desk.webp";
import cameras from "@/assets/krillioner/animated-zone-1-cameras.webp";
import hall from "@/assets/krillioner/animated-zone-2-hall.webp";
import backstage from "@/assets/krillioner/animated-zone-3-backstage.webp";
import parking from "@/assets/krillioner/animated-zone-4-parking.webp";
import street from "@/assets/krillioner/animated-zone-5-street.webp";
import highway from "@/assets/krillioner/animated-zone-6-highway.webp";
import suburb from "@/assets/krillioner/animated-zone-7-suburb.webp";
import centre from "@/assets/krillioner/animated-zone-8-centre.webp";
import palace from "@/assets/krillioner/animated-zone-9-palace.webp";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { ZONES } from "@/lib/games/krillioner";

/** Height of the road in its own units. */
const ROAD_HEIGHT = 560;
/** Width of one picture of the road, in the same units. */
const TILE_WIDTH = 2096;
const OVERLAP = 160;
const PANEL = 2240;
/** The empty contestant's chair facing the host, where the shrimp starts (Amal, 2026-12-20). */
const START = 1193;
const FINISH_IN_PANEL = 1850;

const TILES: ReadonlyArray<string> = [
  desk,
  cameras,
  hall,
  backstage,
  parking,
  street,
  highway,
  suburb,
  centre,
  palace,
];

/**
 * Where the chair stops in a stretch of the road.
 *
 * @param zone - Stretch 0..9.
 * @returns Distance from the left edge of the road, in road units.
 */
function stopOf(zone: number): number {
  const left = zone * (PANEL - OVERLAP);
  if (zone <= 0) {
    return START;
  }
  return left + (zone >= ZONES.length - 1 ? FINISH_IN_PANEL : PANEL / 2);
}

/**
 * Where the chair stands on the drawn road.
 *
 * @param route - Stretches from the host's desk, from `routeOf`.
 * @returns Distance from the left edge of the road, in road units.
 */
function roadX(route: number): number {
  const zone = Math.min(ZONES.length - 1, Math.max(0, Math.floor(route)));
  const here = stopOf(zone);
  return here + (stopOf(zone + 1) - here) * Math.min(1, Math.max(0, route - zone));
}

export interface RoadProps {
  /** Where the chair stands, in stretches. */
  route: number;
  /** How long the camera takes to get there, ms. */
  duration: number;
  /** Pictures loaded so far: stretches 0..reach; the rest wait as dark panels. */
  reach: number;
}

/**
 * The road from the host's desk to the palace as one strip of pictures; the camera keeps the chair in the middle of
 * the stage and stops at both ends of the strip. Ported from Tanya's demo in ru-catfishing (commit e16e478).
 *
 * @param props - Place of the chair, the flight's duration and how far the pictures are loaded.
 * @returns The strip.
 */
export function Road(props: Readonly<RoadProps>): ReactElement {
  const { route, duration, reach } = props;
  return (
    <div
      className="kr-krill-road"
      style={cssVars({
        "--kr-at": roadX(route) / ROAD_HEIGHT,
        "--kr-end": (TILE_WIDTH * TILES.length) / ROAD_HEIGHT,
        "--kr-ms": `${String(duration)}ms`,
      })}
    >
      {TILES.map((url, index) =>
        index <= reach ? (
          <img
            key={url}
            className="kr-krill-tile"
            src={url}
            alt=""
            width={TILE_WIDTH}
            height={ROAD_HEIGHT}
            decoding="async"
            fetchPriority={index <= 1 ? "high" : "low"}
            draggable={false}
          />
        ) : (
          <span key={url} className="kr-krill-tile" />
        ),
      )}
    </div>
  );
}
