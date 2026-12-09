import type { Box, SharePalette } from "../canvas";
import type { AcrosticHero } from "../types";

import { drawLegend } from "./legend";
import { drawOutline, drawPicture } from "./picture";

const MAX_CELL = 64;
const MIN_CELL = 10;
const TALL = 1.26;
const GAP = 0.17;
const SPACE = 0.6;
const GLYPH = 0.5;
const LINE_GAP = 0.3;
const DOTS_ROOM = 130;
const ART_GAP = 40;
const ART_INSET = 22;
const ART_LINE = 4;

interface Placed {
  x: number;
  line: number;
  glyph: string | null;
}

/** Tokens placed in lines, and the width of each line. */
interface Layout {
  placed: Array<Placed>;
  lines: Array<number>;
}

function tokenWidth(token: string | null, cell: number): number {
  return token === null ? cell : cell * GLYPH;
}

/**
 * Lays the words out in lines of the given width; a word longer than a line is broken between cells.
 *
 * @param words - Words of the fact.
 * @param cell - Cell width.
 * @param width - Line width.
 * @returns Tokens with their x and line, and the number of lines.
 */
function layout(words: AcrosticHero["words"], cell: number, width: number): Layout {
  const placed: Array<Placed> = [];
  const lines: Array<number> = [0];
  let x = 0;
  let line = 0;
  const step = (token: string | null): number => tokenWidth(token, cell) + cell * GAP;
  for (const word of words) {
    const size = word.reduce((sum, token) => sum + step(token), 0) - cell * GAP;
    if (x > 0 && x + size > width) {
      line += 1;
      lines.push(0);
      x = 0;
    }
    for (const token of word) {
      if (x > 0 && x + tokenWidth(token, cell) > width) {
        line += 1;
        lines.push(0);
        x = 0;
      }
      placed.push({ glyph: token, line, x });
      x += step(token);
      lines[line] = x - cell * GAP;
    }
    x += cell * SPACE;
  }
  return { lines, placed };
}

/**
 * Draws the fact of Акросстих as empty cells in its own word shape, then one dot per clue.
 *
 * @param context - Canvas.
 * @param hero - The fact's shape and the clue marks.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawAcrostic(
  context: CanvasRenderingContext2D,
  hero: Readonly<AcrosticHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const height = box.h - DOTS_ROOM;
  let cell = MAX_CELL;
  let laid = layout(hero.words, cell, box.w);
  const fits = (): boolean =>
    laid.lines.length * cell * (TALL + LINE_GAP) - cell * LINE_GAP <= height;
  while (cell > MIN_CELL && !fits()) {
    cell -= 2;
    laid = layout(hero.words, cell, box.w);
  }
  const lineHeight = cell * (TALL + LINE_GAP);
  const top = box.y + (height - (laid.lines.length * lineHeight - cell * LINE_GAP)) / 2;
  context.lineWidth = Math.max(2, cell / 16);
  context.strokeStyle = hero.gaveUp ? palette.muted : palette.text;
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const token of laid.placed) {
    const lineWidth = laid.lines[token.line] ?? 0;
    const x = box.x + (box.w - lineWidth) / 2 + token.x;
    const y = top + token.line * lineHeight;
    if (token.glyph === null) {
      context.beginPath();
      context.roundRect(x, y, cell, cell * TALL, Math.max(2, cell / 8));
      context.fillStyle = palette.paper;
      context.fill();
      context.stroke();
    } else {
      context.fillStyle = palette.text;
      context.font = `800 ${String(Math.round(cell * 0.9))}px ${palette.font}`;
      context.fillText(token.glyph, x + (cell * GLYPH) / 2, y + (cell * TALL) / 2);
    }
  }
  context.textBaseline = "alphabetic";
  drawClueDots(context, hero, box, palette);
}

/**
 * Draws the clue dots and their legend along the bottom of the box.
 *
 * @param context - Canvas.
 * @param hero - The clue marks and legend words.
 * @param box - The middle of the picture.
 * @param palette - Colours and font.
 */
function drawClueDots(
  context: CanvasRenderingContext2D,
  hero: Readonly<AcrosticHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const height = box.h - DOTS_ROOM;
  const colors = { given: palette.text, opened: palette.accent, typed: palette.ok };
  const count = hero.marks.length;
  const dot = count > 20 ? 20 : 28;
  const step = Math.min(dot + 14, box.w / Math.max(1, count));
  const dotsY = box.y + height + 34;
  const dotsLeft = box.x + (box.w - (count - 1) * step) / 2;
  hero.marks.forEach((mark, index) => {
    context.beginPath();
    context.arc(dotsLeft + index * step, dotsY, dot / 2, 0, 2 * Math.PI);
    context.fillStyle = colors[mark];
    context.fill();
  });
  drawLegend(
    context,
    [
      { color: colors.typed, word: hero.legend[0] },
      { color: colors.opened, word: hero.legend[1] },
      { color: colors.given, word: hero.legend[2] },
    ],
    box.x + box.w / 2,
    box.y + box.h - 28,
    palette,
  );
}

/**
 * Draws Акросстих with its mascot instead of the empty cells: the outline of the source article's picture in a frame
 * on the left when there is one, the mascot beside it (or alone in the middle), then the clue dots.
 *
 * @param context - Canvas.
 * @param hero - The clue marks and the article outline.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 * @param mascot - The loaded mascot picture.
 */
export function drawAcrosticMascot(
  context: CanvasRenderingContext2D,
  hero: Readonly<AcrosticHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
  mascot: CanvasImageSource & { width: number; height: number },
): void {
  const height = box.h - DOTS_ROOM;
  const art = hero.art ?? null;
  if (art === null) {
    drawPicture(context, mascot, { h: height, w: box.w, x: box.x, y: box.y });
  } else {
    const half = (box.w - ART_GAP) / 2;
    const scale = Math.min(half / art.width, height / art.height);
    const frame = {
      h: art.height * scale,
      w: art.width * scale,
      x: box.x + half - art.width * scale,
      y: box.y + (height - art.height * scale) / 2,
    };
    context.beginPath();
    context.roundRect(frame.x, frame.y, frame.w, frame.h, 18);
    context.fillStyle = palette.surface;
    context.fill();
    context.lineWidth = ART_LINE;
    context.strokeStyle = palette.text;
    context.stroke();
    drawOutline(
      context,
      art,
      {
        h: frame.h - 2 * ART_INSET,
        w: frame.w - 2 * ART_INSET,
        x: frame.x + ART_INSET,
        y: frame.y + ART_INSET,
      },
      palette.text,
    );
    drawPicture(context, mascot, { h: height, w: half, x: box.x + half + ART_GAP, y: box.y });
  }
  drawClueDots(context, hero, box, palette);
}
