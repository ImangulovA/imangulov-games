import { fitFont } from "../canvas";
import type { Box, SharePalette } from "../canvas";
import type { KrillionerColumn, KrillionerHero } from "../types";

const LABEL = 56;
const GROUP_GAP = 36;
const COLUMN_GAP = 28;
const STAR = 40;
const STAR_GAP = 10;
const STUB = 10;
const LINE = 4;
const RADIUS = 10;
const LABEL_FONT = 34;
const LABEL_MIN = 24;
const STAR_POINTS = 5;
const STAR_INNER = 0.45;

/**
 * Draws a five-pointed star.
 *
 * @param context - Canvas.
 * @param center - Centre of the star.
 * @param center.x - Centre x.
 * @param center.y - Centre y.
 * @param size - Width of the star, px.
 * @param color - Fill.
 */
function drawStar(
  context: CanvasRenderingContext2D,
  center: Readonly<{ x: number; y: number }>,
  size: number,
  color: string,
): void {
  const outer = size / 2;
  context.beginPath();
  for (let index = 0; index < STAR_POINTS * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : outer * STAR_INNER;
    const angle = -Math.PI / 2 + (index * Math.PI) / STAR_POINTS;
    const x = center.x + radius * Math.cos(angle);
    const y = center.y + radius * Math.sin(angle);
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

/**
 * Draws one mode: its name and result above a row of columns standing on a line.
 *
 * @param context - Canvas.
 * @param group - Name, result and columns.
 * @param group.label - Name of the mode.
 * @param group.total - Result of the mode.
 * @param group.columns - One column per prompt.
 * @param box - Where to draw.
 * @param input - Highest step and colours.
 * @param input.top - Highest step.
 * @param input.palette - Colours and font.
 */
function drawGroup(
  context: CanvasRenderingContext2D,
  group: Readonly<{ label: string; total: string; columns: ReadonlyArray<KrillionerColumn> }>,
  box: Readonly<Box>,
  input: Readonly<{ top: number; palette: Readonly<SharePalette> }>,
): void {
  const { palette, top } = input;
  context.textBaseline = "middle";
  context.textAlign = "left";
  context.fillStyle = palette.text;
  fitFont(context, group.label, {
    family: palette.font,
    max: LABEL_FONT,
    min: LABEL_MIN,
    weight: 800,
    width: box.w / 2,
  });
  context.fillText(group.label, box.x, box.y + LABEL / 2);
  context.textAlign = "right";
  context.fillStyle = palette.muted;
  fitFont(context, group.total, {
    family: palette.font,
    max: LABEL_FONT,
    min: LABEL_MIN,
    weight: 800,
    width: box.w / 2,
  });
  context.fillText(group.total, box.x + box.w, box.y + LABEL / 2);

  const count = Math.max(1, group.columns.length);
  const width = (box.w - COLUMN_GAP * (count - 1)) / count;
  const base = box.y + box.h;
  const room = box.h - LABEL - STAR - STAR_GAP;
  group.columns.forEach((column, index) => {
    const x = box.x + index * (width + COLUMN_GAP);
    const height = column.step <= 0 ? STUB : Math.max(STUB, (room * column.step) / top);
    context.beginPath();
    context.roundRect(x, base - height, width, height, [RADIUS, RADIUS, 0, 0]);
    context.fillStyle =
      column.step <= 0 ? palette.border : column.color === "" ? palette.tint : column.color;
    context.fill();
    context.lineWidth = LINE;
    context.strokeStyle = column.step <= 0 ? palette.muted : palette.text;
    context.stroke();
    if (column.golden) {
      drawStar(
        context,
        { x: x + width / 2, y: base - height - STAR_GAP - STAR / 2 },
        STAR,
        palette.accent,
      );
    }
  });
  context.fillStyle = palette.text;
  context.fillRect(box.x, base - LINE / 2, box.w, LINE);
}

/**
 * Draws the day of «Кто хочет стать криллионером?»: per played mode a row of seven columns, each as high as the step
 * reached on its prompt and coloured by the prompt's stage of the road, with a star over a golden answer.
 *
 * @param context - Canvas.
 * @param hero - Modes and steps.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawKrillioner(
  context: CanvasRenderingContext2D,
  hero: Readonly<KrillionerHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const count = Math.max(1, hero.groups.length);
  const height = (box.h - GROUP_GAP * (count - 1)) / count;
  hero.groups.forEach((group, index) => {
    drawGroup(
      context,
      group,
      { ...box, h: height, y: box.y + index * (height + GROUP_GAP) },
      { palette, top: hero.top },
    );
  });
}
