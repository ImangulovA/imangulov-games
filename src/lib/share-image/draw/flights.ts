import type { Box, SharePalette } from "../canvas";
import type { FlightsHero, LegBucket } from "../types";

import { drawLegend } from "./legend";

const PER_ROW = 5;
const RADIUS = 44;
const STEP_X = 180;
const STEP_Y = 132;
const LEGEND_ROOM = 70;

function bucketColor(bucket: LegBucket, palette: Readonly<SharePalette>): string {
  // The squares of the text share: green, yellow, orange, red (`square` in share-rows.ts).
  const colors: Record<LegBucket, string> = {
    far: palette.accent,
    miss: palette.bad,
    near: palette.ok,
    warm: palette.tint,
  };
  return colors[bucket];
}

function drawPlane(context: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  context.save();
  context.translate(x, y);
  context.rotate(Math.PI / 4);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -30);
  context.quadraticCurveTo(5, -26, 5, -16);
  context.lineTo(5, -6);
  context.lineTo(28, 8);
  context.lineTo(28, 14);
  context.lineTo(5, 6);
  context.lineTo(5, 20);
  context.lineTo(12, 26);
  context.lineTo(12, 30);
  context.lineTo(0, 26);
  context.lineTo(-12, 30);
  context.lineTo(-12, 26);
  context.lineTo(-5, 20);
  context.lineTo(-5, 6);
  context.lineTo(-28, 14);
  context.lineTo(-28, 8);
  context.lineTo(-5, -6);
  context.lineTo(-5, -16);
  context.quadraticCurveTo(-5, -26, 0, -30);
  context.fill();
  context.restore();
}

/**
 * Height the chain of flights and its legend need, so the rest of the middle can hold the mascot.
 *
 * @param hero - The flights.
 * @returns Height, px.
 */
export function flightsHeight(hero: Readonly<FlightsHero>): number {
  const count = hero.legs.length + (hero.found ? 0 : 1);
  const rows = Math.max(1, Math.ceil(count / PER_ROW));
  return (rows - 1) * STEP_Y + 2 * RADIUS + 16 + LEGEND_ROOM + 40;
}

/**
 * Draws the flights of «Куда летим?» as a winding chain of nodes coloured by closeness; the node layout is fixed,
 * so it says nothing about where the cities are.
 *
 * @param context - Canvas.
 * @param hero - Closeness of each flight.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawFlights(
  context: CanvasRenderingContext2D,
  hero: Readonly<FlightsHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const count = hero.legs.length + (hero.found ? 0 : 1);
  const rows = Math.max(1, Math.ceil(count / PER_ROW));
  // A short chain sits in the middle; a longer one winds over full rows.
  const across = Math.min(count, PER_ROW);
  const left = box.x + (box.w - (across - 1) * STEP_X) / 2;
  const top = box.y + (box.h - LEGEND_ROOM - (rows - 1) * STEP_Y) / 2;
  const centers = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / PER_ROW);
    const column = index % PER_ROW;
    const along = row % 2 === 0 ? column : across - 1 - column;
    return { x: left + along * STEP_X, y: top + row * STEP_Y };
  });
  context.lineCap = "round";
  context.lineWidth = 8;
  context.strokeStyle = palette.border;
  context.beginPath();
  centers.forEach((center, index) => {
    if (index === 0) {
      context.moveTo(center.x, center.y);
    } else {
      context.lineTo(center.x, center.y);
    }
  });
  context.stroke();

  context.textAlign = "center";
  context.textBaseline = "middle";
  centers.forEach((center, index) => {
    const leg = hero.legs[index];
    context.beginPath();
    context.arc(center.x, center.y, RADIUS, 0, 2 * Math.PI);
    context.lineWidth = 5;
    context.strokeStyle = palette.text;
    if (leg === undefined) {
      context.fillStyle = palette.paper;
      context.fill();
      context.setLineDash([10, 8]);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = palette.text;
      context.font = `900 44px ${palette.font}`;
      context.fillText("?", center.x, center.y + 2);
      return;
    }
    const last = hero.found && index === hero.legs.length - 1;
    context.fillStyle = last ? palette.text : bucketColor(leg, palette);
    context.fill();
    context.stroke();
    if (last) {
      context.beginPath();
      context.arc(center.x, center.y, RADIUS + 12, 0, 2 * Math.PI);
      context.lineWidth = 8;
      context.strokeStyle = palette.ok;
      context.stroke();
      drawPlane(context, center.x, center.y, palette.paper);
      return;
    }
    context.fillStyle = leg === "warm" ? palette.text : palette.onAccent;
    context.font = `800 32px ${palette.font}`;
    context.fillText(String(index + 1), center.x, center.y + 2);
  });
  context.textBaseline = "alphabetic";

  const buckets: ReadonlyArray<LegBucket> = ["near", "warm", "far", "miss"];
  drawLegend(
    context,
    buckets.map((bucket, index) => ({
      color: bucketColor(bucket, palette),
      word: hero.legend[index] ?? "",
    })),
    box.x + box.w / 2,
    box.y + box.h - LEGEND_ROOM / 2,
    palette,
  );
}
