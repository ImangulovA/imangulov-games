import type { Box, SharePalette } from "../canvas";
import type { CatchTile, KotorybHero } from "../types";

import { drawLegend } from "./legend";
import { drawOutline } from "./picture";

const COLUMNS = 5;
const GAP = 22;
const BORDER = 8;
const INSET = 14;
const RADIUS = 26;
const LEGEND_ROOM = 70;

function tileColor(tile: CatchTile, palette: Readonly<SharePalette>): string {
  // Badge colours of the end panel (.kr-badge--win / --half in styles.css); a miss is red, a skip muted.
  if (tile === "win") {
    return palette.ok;
  }
  if (tile === "half") {
    return palette.accent;
  }
  return tile === "skip" || tile === null ? palette.muted : palette.bad;
}

function drawMark(
  context: CanvasRenderingContext2D,
  tile: CatchTile,
  x: number,
  y: number,
  palette: Readonly<SharePalette>,
): void {
  const radius = 24;
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fillStyle = tileColor(tile, palette);
  context.fill();
  context.strokeStyle = palette.onAccent;
  context.fillStyle = palette.onAccent;
  context.lineWidth = 6;
  context.lineCap = "round";
  context.beginPath();
  if (tile === "win") {
    context.moveTo(x - 10, y);
    context.lineTo(x - 2, y + 9);
    context.lineTo(x + 11, y - 8);
    context.stroke();
  } else if (tile === "half") {
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `900 28px ${palette.font}`;
    context.fillText("½", x, y + 2);
    context.textBaseline = "alphabetic";
  } else if (tile === "lose") {
    context.moveTo(x - 9, y - 9);
    context.lineTo(x + 9, y + 9);
    context.moveTo(x + 9, y - 9);
    context.lineTo(x - 9, y + 9);
    context.stroke();
  } else {
    context.moveTo(x - 10, y);
    context.lineTo(x + 10, y);
    context.stroke();
  }
}

/**
 * Draws one tile per article of Которыб: the border and the corner mark tell win, half, miss or skip; inside, the
 * outline of the article picture when it could be read, else nothing.
 *
 * @param context - Canvas.
 * @param hero - Tiles and outlines.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawKotoryb(
  context: CanvasRenderingContext2D,
  hero: Readonly<KotorybHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const rows = Math.max(1, Math.ceil(hero.tiles.length / COLUMNS));
  const size = Math.min(
    (box.w - (COLUMNS - 1) * GAP) / COLUMNS,
    (box.h - LEGEND_ROOM - (rows - 1) * GAP) / rows,
  );
  const left = box.x + (box.w - (COLUMNS * size + (COLUMNS - 1) * GAP)) / 2;
  const top = box.y + (box.h - LEGEND_ROOM - (rows * size + (rows - 1) * GAP)) / 2;
  hero.tiles.forEach((tile, index) => {
    const x = left + (index % COLUMNS) * (size + GAP);
    const y = top + Math.floor(index / COLUMNS) * (size + GAP);
    context.beginPath();
    context.roundRect(x, y, size, size, RADIUS);
    context.fillStyle = palette.paper;
    context.fill();
    const art = hero.outlines[index] ?? null;
    if (art === null) {
      context.beginPath();
      context.roundRect(
        x + BORDER,
        y + BORDER,
        size - 2 * BORDER,
        size - 2 * BORDER,
        RADIUS - BORDER,
      );
      context.fillStyle = palette.surface;
      context.fill();
    } else {
      const inner = BORDER + INSET;
      drawOutline(
        context,
        art,
        { h: size - 2 * inner, w: size - 2 * inner, x: x + inner, y: y + inner },
        palette.text,
      );
    }
    context.beginPath();
    context.roundRect(x + BORDER / 2, y + BORDER / 2, size - BORDER, size - BORDER, RADIUS);
    context.lineWidth = BORDER;
    context.strokeStyle = tileColor(tile, palette);
    context.stroke();
    drawMark(context, tile, x + size - 20, y + 20, palette);
  });
  drawLegend(
    context,
    [
      { color: palette.ok, word: "угадано" },
      { color: palette.accent, word: "½ очка" },
      { color: palette.bad, word: "мимо" },
      { color: palette.muted, word: "пропуск" },
    ],
    box.x + box.w / 2,
    box.y + box.h - LEGEND_ROOM / 2,
    palette,
  );
}
