import { fitFont } from "../canvas";
import type { Box, SharePalette } from "../canvas";
import type { KrugozorHero } from "../types";

const ORB = 54;
const ORB_GAP = 24;
const HEART = 40;
const ICON_GAP = 8;
const RING = 6;
const ROW_MAX = 140;
const TITLE_GAP = 40;
const TITLE_MAX = 40;
const TITLE_MIN = 32;
const LINE = 3;
const SUMMARY = 56;
const TURN = 2 * Math.PI;
const UP = -Math.PI / 2;

function quizColor(index: number, palette: Readonly<SharePalette>): string {
  // The quiz colours of the game (ORB_COLORS in Krugozor.tsx).
  return [palette.accent, palette.ok, palette.text, palette.muted][index % 4] ?? palette.text;
}

function drawOrb(
  context: CanvasRenderingContext2D,
  center: { x: number; y: number },
  part: { filled: number; of: number },
  color: string,
): void {
  const radius = ORB / 2 - RING / 2;
  const full = part.filled >= part.of;
  context.fillStyle = color;
  context.strokeStyle = color;
  if (full) {
    context.beginPath();
    context.arc(center.x, center.y, radius, 0, TURN);
    context.fill();
  } else if (part.filled > 0) {
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.arc(center.x, center.y, radius, UP, UP + (part.filled / part.of) * TURN);
    context.closePath();
    context.fill();
  }
  if (!full && part.of > 1) {
    context.lineWidth = 2;
    for (let index = 0; index < part.of; index += 1) {
      const angle = UP + (index / part.of) * TURN;
      context.beginPath();
      context.moveTo(center.x, center.y);
      context.lineTo(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
      context.stroke();
    }
  }
  context.lineWidth = RING;
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, TURN);
  context.stroke();
}

function heartPath(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const s = size / 2;
  context.beginPath();
  context.moveTo(x, y + s * 0.9);
  context.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.45);
  context.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  context.closePath();
}

/**
 * Splits a title into lines that fit a width at the current font: one line, or two split at a space.
 *
 * @param context - Canvas with the font set.
 * @param title - Quiz title.
 * @param width - Width to fit, px.
 * @returns One or two lines.
 */
function titleLines(context: CanvasRenderingContext2D, title: string, width: number): Array<string> {
  if (context.measureText(title).width <= width) {
    return [title];
  }
  const words = title.split(" ");
  let best: Array<string> = [title];
  let bestWidth = Number.POSITIVE_INFINITY;
  for (let cut = 1; cut < words.length; cut += 1) {
    const lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
    const widest = Math.max(...lines.map((line) => context.measureText(line).width));
    if (widest < bestWidth) {
      best = lines;
      bestWidth = widest;
    }
  }
  return best;
}

/**
 * Draws each quiz of Кругозор as a row under a line of its colour: the title on the left, the orbs over the hearts
 * left on the right; below the rows, how many hearts are left in all.
 *
 * @param context - Canvas.
 * @param hero - Titles, orbs and hearts.
 * @param box - Where to draw.
 * @param palette - Colours.
 */
export function drawKrugozor(
  context: CanvasRenderingContext2D,
  hero: Readonly<KrugozorHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const iconsWidth = 3 * ORB + 2 * ORB_GAP;
  const iconsLeft = box.x + box.w - iconsWidth;
  const titleWidth = box.w - iconsWidth - TITLE_GAP;
  const rowsHeight = box.h - SUMMARY;
  const pitch = Math.min(ROW_MAX, rowsHeight / Math.max(1, hero.rows.length));
  const top = box.y + (rowsHeight - pitch * hero.rows.length) / 2;
  const iconsHeight = ORB + ICON_GAP + HEART;
  hero.rows.forEach((row, rowIndex) => {
    const rowTop = top + rowIndex * pitch;
    const middle = rowTop + LINE + (pitch - LINE) / 2;
    const color = quizColor(rowIndex, palette);
    context.fillStyle = color;
    context.fillRect(box.x, rowTop, box.w, LINE);

    const size = fitFont(context, row.title, {
      family: palette.font,
      max: TITLE_MAX,
      min: TITLE_MIN,
      weight: 800,
      width: titleWidth,
    });
    const lines = titleLines(context, row.title, titleWidth);
    const lineHeight = size * 1.15;
    context.fillStyle = palette.text;
    context.textAlign = "left";
    context.textBaseline = "middle";
    lines.forEach((line, index) => {
      context.fillText(line, box.x, middle + (index - (lines.length - 1) / 2) * lineHeight, titleWidth);
    });

    const orbY = middle - iconsHeight / 2 + ORB / 2;
    const heartY = middle + iconsHeight / 2 - HEART / 2;
    row.parts.forEach((part, index) => {
      drawOrb(context, { x: iconsLeft + ORB / 2 + index * (ORB + ORB_GAP), y: orbY }, part, color);
    });
    for (let index = 0; index < hero.maxHearts; index += 1) {
      heartPath(context, iconsLeft + ORB / 2 + index * (ORB + ORB_GAP), heartY, HEART);
      if (index < row.hearts) {
        context.fillStyle = palette.bad;
        context.fill();
      } else {
        context.lineWidth = 3;
        context.strokeStyle = palette.muted;
        context.stroke();
      }
    }
  });

  const left = hero.rows.reduce((sum, row) => sum + Math.max(0, row.hearts), 0);
  const all = hero.rows.length * hero.maxHearts;
  context.fillStyle = palette.muted;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `500 34px ${palette.font}`;
  context.fillText(
    `Сердец осталось: ${String(left)} из ${String(all)}`,
    box.x + box.w / 2,
    top + pitch * hero.rows.length + SUMMARY / 2,
  );
}
