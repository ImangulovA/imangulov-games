import type { Box, SharePalette } from "../canvas";
import type { KrugozorHero } from "../types";

const ORB = 110;
const ORB_GAP = 30;
const HEART = 56;
const HEART_GAP = 22;
const GROUP_GAP = 90;
const RING = 8;
const ROW_MAX = 140;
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
 * Draws the orbs and hearts of each quiz of Кругозор, one row per quiz, in the game's quiz colours.
 *
 * @param context - Canvas.
 * @param hero - Orbs and hearts.
 * @param box - Where to draw.
 * @param palette - Colours.
 */
export function drawKrugozor(
  context: CanvasRenderingContext2D,
  hero: Readonly<KrugozorHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const orbsWidth = 3 * ORB + 2 * ORB_GAP;
  const heartsWidth = hero.maxHearts * HEART + (hero.maxHearts - 1) * HEART_GAP;
  const left = box.x + (box.w - orbsWidth - GROUP_GAP - heartsWidth) / 2;
  const pitch = Math.min(ROW_MAX, box.h / Math.max(1, hero.rows.length));
  const top = box.y + (box.h - pitch * hero.rows.length) / 2 + pitch / 2;
  hero.rows.forEach((row, rowIndex) => {
    const y = top + rowIndex * pitch;
    const color = quizColor(rowIndex, palette);
    row.parts.forEach((part, index) => {
      drawOrb(context, { x: left + ORB / 2 + index * (ORB + ORB_GAP), y }, part, color);
    });
    const heartsLeft = left + orbsWidth + GROUP_GAP;
    for (let index = 0; index < hero.maxHearts; index += 1) {
      heartPath(context, heartsLeft + HEART / 2 + index * (HEART + HEART_GAP), y, HEART);
      if (index < row.hearts) {
        context.fillStyle = palette.bad;
        context.fill();
      } else {
        context.lineWidth = 4;
        context.strokeStyle = palette.muted;
        context.stroke();
      }
    }
  });
}
