import { fitFont } from "../canvas";
import type { Box, SharePalette } from "../canvas";
import type { KrillionerColumn, KrillionerHero, KrillionerRow, KrillionerRowsHero } from "../types";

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
 * Draws a mode's name on the left and its result on the right, above its columns or rows.
 *
 * @param context - Canvas.
 * @param group - Name and result.
 * @param group.label - Name of the mode.
 * @param group.total - Result of the mode.
 * @param box - The group's box; the line takes its top.
 * @param palette - Colours and font.
 */
function drawLabel(
  context: CanvasRenderingContext2D,
  group: Readonly<{ label: string; total: string }>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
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
  drawLabel(context, group, box, palette);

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

const ROW_TOP = 14;
const NUMBER = 44;
const ANSWER_FONT = 34;
const ANSWER_MIN = 20;
const SMALL_FONT = 26;
const SMALL_MIN = 18;
const BAR_SHARE = 0.3;
const BAR_SHARE_WIDE = 0.6;
/** From this width on, a row has room for the sum on the answer's line. */
const WIDE = 600;
const BAR_HEIGHT = 18;
const BAR_LINE = 3;
const ROW_STAR = 28;
const HAIRLINE = 2;

/**
 * Draws one prompt of the picture with answers: its number, the answer (and a star when golden) on the first line;
 * a bar as long as the step and the share on the second; the sum on the first line in a wide row, else the second.
 *
 * @param context - Canvas.
 * @param row - The prompt.
 * @param box - Where to draw.
 * @param input - Number, highest step and colours.
 * @param input.number - Number of the prompt, from 1.
 * @param input.top - Highest step.
 * @param input.palette - Colours and font.
 */
function drawRow(
  context: CanvasRenderingContext2D,
  row: Readonly<KrillionerRow>,
  box: Readonly<Box>,
  input: Readonly<{ number: number; top: number; palette: Readonly<SharePalette> }>,
): void {
  const { number, palette, top } = input;
  const missed = row.step <= 0;
  const first = box.y + box.h * 0.32;
  const second = box.y + box.h * 0.74;
  const left = box.x + NUMBER;
  const width = box.w - NUMBER;
  context.textBaseline = "middle";

  context.textAlign = "left";
  context.fillStyle = palette.muted;
  context.font = `800 ${String(SMALL_FONT)}px ${palette.font}`;
  context.fillText(String(number), box.x, first);

  const wide = box.w >= WIDE;
  let sumRoom = 0;
  if (wide) {
    context.textAlign = "right";
    context.fillStyle = missed ? palette.muted : palette.text;
    context.font = `800 ${String(ANSWER_FONT)}px ${palette.font}`;
    context.fillText(row.sum, box.x + box.w, first);
    sumRoom = context.measureText(row.sum).width + STAR_GAP * 2;
    context.textAlign = "left";
  }
  const starRoom = row.golden ? ROW_STAR + STAR_GAP : 0;
  const room = width - starRoom - sumRoom;
  context.fillStyle = missed ? palette.muted : palette.text;
  fitFont(context, row.answer, {
    family: palette.font,
    max: ANSWER_FONT,
    min: ANSWER_MIN,
    weight: 800,
    width: room,
  });
  let answer = row.answer;
  while (answer.length > 1 && context.measureText(answer).width > room) {
    answer = `${answer.slice(0, -2)}…`;
  }
  context.fillText(answer, left, first);
  if (row.golden) {
    const end = left + context.measureText(answer).width;
    drawStar(context, { x: end + STAR_GAP + ROW_STAR / 2, y: first }, ROW_STAR, palette.accent);
  }

  const track = Math.round(width * (wide ? BAR_SHARE_WIDE : BAR_SHARE));
  const filled = missed ? 0 : Math.max(BAR_HEIGHT, (track * row.step) / top);
  context.beginPath();
  context.roundRect(left, second - BAR_HEIGHT / 2, track, BAR_HEIGHT, BAR_HEIGHT / 2);
  context.fillStyle = palette.surface;
  context.fill();
  context.lineWidth = BAR_LINE;
  context.strokeStyle = palette.border;
  context.stroke();
  if (filled > 0) {
    context.beginPath();
    context.roundRect(left, second - BAR_HEIGHT / 2, filled, BAR_HEIGHT, BAR_HEIGHT / 2);
    context.fillStyle = row.color === "" ? palette.tint : row.color;
    context.fill();
    context.strokeStyle = palette.text;
    context.stroke();
  }

  context.fillStyle = palette.muted;
  context.font = `500 ${String(SMALL_FONT)}px ${palette.font}`;
  context.fillText(row.share, left + track + STAR_GAP, second);
  if (wide) {
    return;
  }
  const shareWidth = row.share === "" ? 0 : context.measureText(row.share).width + STAR_GAP * 2;
  context.textAlign = "right";
  context.fillStyle = missed ? palette.muted : palette.text;
  fitFont(context, row.sum, {
    family: palette.font,
    max: SMALL_FONT,
    min: SMALL_MIN,
    weight: 800,
    width: width - track - STAR_GAP - shareWidth,
  });
  context.fillText(row.sum, box.x + box.w, second);
}

/**
 * Draws one mode of the picture with answers: its name and result, then a row per prompt.
 *
 * @param context - Canvas.
 * @param group - Name, result and rows.
 * @param group.label - Name of the mode.
 * @param group.total - Result of the mode.
 * @param group.rows - One row per prompt.
 * @param box - Where to draw.
 * @param input - Highest step and colours.
 * @param input.top - Highest step.
 * @param input.palette - Colours and font.
 */
function drawRowsGroup(
  context: CanvasRenderingContext2D,
  group: Readonly<{ label: string; total: string; rows: ReadonlyArray<KrillionerRow> }>,
  box: Readonly<Box>,
  input: Readonly<{ top: number; palette: Readonly<SharePalette> }>,
): void {
  const { palette, top } = input;
  drawLabel(context, group, box, palette);
  const count = Math.max(1, group.rows.length);
  const start = box.y + LABEL + ROW_TOP;
  const height = (box.h - LABEL - ROW_TOP) / count;
  group.rows.forEach((row, index) => {
    const y = start + index * height;
    context.fillStyle = palette.border;
    context.fillRect(box.x, y, box.w, HAIRLINE);
    drawRow(context, row, { ...box, h: height, y }, { number: index + 1, palette, top });
  });
}

/**
 * Draws the day of «Кто хочет стать криллионером?» with answers: the played modes side by side, each a numbered row
 * per prompt with the answer, a bar as long as the step in the colour of the prompt's stage, the share and the sum.
 *
 * @param context - Canvas.
 * @param hero - Modes and rows.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawKrillionerRows(
  context: CanvasRenderingContext2D,
  hero: Readonly<KrillionerRowsHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const count = Math.max(1, hero.groups.length);
  const width = (box.w - GROUP_GAP * (count - 1)) / count;
  hero.groups.forEach((group, index) => {
    drawRowsGroup(
      context,
      group,
      { ...box, w: width, x: box.x + index * (width + GROUP_GAP) },
      { palette, top: hero.top },
    );
  });
}
