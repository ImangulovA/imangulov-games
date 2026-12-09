import type { SharePalette } from "../canvas";

/**
 * Draws a centred row of colour swatches with their words.
 *
 * @param context - Canvas.
 * @param items - Colour and word of each swatch.
 * @param center - Centre x.
 * @param y - Middle y of the row.
 * @param palette - Colours and font.
 */
export function drawLegend(
  context: CanvasRenderingContext2D,
  items: ReadonlyArray<{ color: string; word: string }>,
  center: number,
  y: number,
  palette: Readonly<SharePalette>,
): void {
  const swatch = 26;
  const inner = 12;
  const gap = 36;
  context.font = `500 28px ${palette.font}`;
  const widths = items.map((item) => swatch + inner + context.measureText(item.word).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + gap * (items.length - 1);
  let x = center - total / 2;
  context.textAlign = "left";
  context.textBaseline = "middle";
  items.forEach((item, index) => {
    context.beginPath();
    context.roundRect(x, y - swatch / 2, swatch, swatch, 6);
    context.fillStyle = item.color;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = palette.text;
    context.stroke();
    context.fillStyle = palette.muted;
    context.fillText(item.word, x + swatch + inner, y + 1);
    x += (widths[index] ?? 0) + gap;
  });
  context.textBaseline = "alphabetic";
}
