import type { Box, SharePalette } from "../canvas";
import type { AnagramCell, AnagramHero } from "../types";

const MAX_TILE = 88;
const GAP = 12;
const LABEL = 44;
const ROW_GAP = 46;

function cellColors(
  cell: AnagramCell,
  palette: Readonly<SharePalette>,
): { fill: string; stroke: string } {
  const colors: Record<AnagramCell, { fill: string; stroke: string }> = {
    empty: { fill: palette.paper, stroke: palette.text },
    final: { fill: palette.accent, stroke: palette.text },
    lost: { fill: palette.surface, stroke: palette.muted },
    opened: { fill: palette.accent, stroke: palette.text },
    solved: { fill: palette.ok, stroke: palette.text },
  };
  return colors[cell];
}

/**
 * Draws the three rows of the anagram as empty tiles sized to the words: solved green, opened by help orange.
 *
 * @param context - Canvas.
 * @param hero - Rows of tiles.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawAnagram(
  context: CanvasRenderingContext2D,
  hero: Readonly<AnagramHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const longest = Math.max(1, ...hero.rows.map((row) => row.cells.length));
  const tile = Math.min(MAX_TILE, (box.w - (longest - 1) * GAP) / longest);
  const rowHeight = LABEL + tile;
  const total = hero.rows.length * rowHeight + (hero.rows.length - 1) * ROW_GAP;
  const top = box.y + (box.h - total) / 2;
  context.textAlign = "center";
  hero.rows.forEach((row, rowIndex) => {
    const y = top + rowIndex * (rowHeight + ROW_GAP);
    context.fillStyle = palette.muted;
    context.font = `500 30px ${palette.font}`;
    context.fillText(row.label, box.x + box.w / 2, y + 30);
    const width = row.cells.length * tile + (row.cells.length - 1) * GAP;
    const left = box.x + (box.w - width) / 2;
    row.cells.forEach((cell, index) => {
      const colors = cellColors(cell, palette);
      context.beginPath();
      context.roundRect(left + index * (tile + GAP), y + LABEL, tile, tile, tile / 6);
      context.fillStyle = colors.fill;
      context.fill();
      context.lineWidth = 4;
      context.strokeStyle = colors.stroke;
      context.stroke();
    });
  });
}
