import type { ShareFrame } from "./types";

/** Size of every result picture: 4:5, the shape feeds show uncropped. */
export const WIDTH = 1080;
export const HEIGHT = 1350;

/** Colours and font of a picture, read from the design tokens of the page. */
export interface SharePalette {
  font: string;
  game: string;
  paper: string;
  text: string;
  muted: string;
  accent: string;
  ok: string;
  bad: string;
  tint: string;
  surface: string;
  border: string;
  onAccent: string;
}

/** Where a game draws its own part of the picture. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const CARD = { h: 1270, r: 40, w: 1000, x: 40, y: 40 };
const PAD = 96;
const CONTENT = WIDTH - 2 * PAD;
const BAND = 150;
const LINE = 4;

/** The middle of the picture, between the result lines and the link band. */
export const HERO: Box = { h: 560, w: CONTENT, x: PAD, y: 570 };

/** Where the mascot stands beside the result lines, when the middle of the picture has no room for it. */
export const SIDE: Box = { h: 300, w: 200, x: WIDTH - PAD - 200 + 30, y: 262 };

/**
 * Sets the font so that a text fits a width, shrinking from the largest size.
 *
 * @param context - Canvas.
 * @param text - Text to fit.
 * @param spec - Weight, family, sizes and width.
 * @param spec.weight - Font weight.
 * @param spec.family - Font family.
 * @param spec.max - Largest size, px.
 * @param spec.min - Smallest size, px.
 * @param spec.width - Width to fit, px.
 * @returns The size used.
 */
export function fitFont(
  context: CanvasRenderingContext2D,
  text: string,
  spec: { weight: number; family: string; max: number; min: number; width: number },
): number {
  let size = spec.max;
  for (; size > spec.min; size -= 2) {
    context.font = `${String(spec.weight)} ${String(size)}px ${spec.family}`;
    if (context.measureText(text).width <= spec.width) {
      return size;
    }
  }
  context.font = `${String(spec.weight)} ${String(spec.min)}px ${spec.family}`;
  return spec.min;
}

/**
 * Splits text at the space that makes its two halves the most even in width (in the current font).
 *
 * @param context - Canvas with the font set.
 * @param text - Text with at least one space.
 * @returns Two lines, or null when the text has no space.
 */
function splitEven(context: CanvasRenderingContext2D, text: string): [string, string] | null {
  const words = text.split(" ");
  let best: [string, string] | null = null;
  let bestWidth = Number.POSITIVE_INFINITY;
  for (let cut = 1; cut < words.length; cut += 1) {
    const first = words.slice(0, cut).join(" ");
    const second = words.slice(cut).join(" ");
    const width = Math.max(context.measureText(first).width, context.measureText(second).width);
    if (width < bestWidth) {
      bestWidth = width;
      best = [first, second];
    }
  }
  return best;
}

/** Lines of fitted text and their font size. */
export interface FittedLines {
  /** One line, or two. */
  lines: ReadonlyArray<string>;
  /** Font size, px. */
  size: number;
}

/**
 * Fits text on one line from `max` down to `min`; text that does not fit even at `min` goes on two even lines, fitted
 * from `twoMax` down to `twoMin` (both lines at one size). Leaves the font set.
 *
 * @param context - Canvas.
 * @param text - Text to fit.
 * @param spec - Font weight and family, sizes and the width to fit in.
 * @returns The lines (one or two) and their font size.
 */
export function fitLines(
  context: CanvasRenderingContext2D,
  text: string,
  spec: { weight: number; family: string; max: number; min: number; twoMax: number; twoMin: number; width: number },
): FittedLines {
  const size = fitFont(context, text, spec);
  if (context.measureText(text).width <= spec.width) {
    return { lines: [text], size };
  }
  const halves = splitEven(context, text);
  if (halves === null) {
    return { lines: [text], size };
  }
  const longer = halves.reduce((a, b) => (context.measureText(a).width >= context.measureText(b).width ? a : b));
  const twoSize = fitFont(context, longer, { ...spec, max: spec.twoMax, min: spec.twoMin });
  return { lines: halves, size: twoSize };
}

/**
 * Draws a winner's cup as shapes, so it looks the same on every system (no emoji font).
 *
 * @param context - Canvas.
 * @param cx - Centre x.
 * @param top - Top y.
 * @param size - Height, px.
 * @param color - Fill.
 */
export function drawCup(
  context: CanvasRenderingContext2D,
  cx: number,
  top: number,
  size: number,
  color: string,
): void {
  const unit = size / 10;
  context.save();
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = unit * 0.9;
  context.beginPath();
  context.moveTo(cx - 3.2 * unit, top);
  context.lineTo(cx + 3.2 * unit, top);
  context.quadraticCurveTo(cx + 3 * unit, top + 5.2 * unit, cx, top + 5.6 * unit);
  context.quadraticCurveTo(cx - 3 * unit, top + 5.2 * unit, cx - 3.2 * unit, top);
  context.fill();
  for (const side of [-1, 1]) {
    context.beginPath();
    context.arc(cx + side * 3.3 * unit, top + 1.7 * unit, 1.4 * unit, 0, 2 * Math.PI);
    context.stroke();
  }
  context.fillRect(cx - 0.6 * unit, top + 5.4 * unit, 1.2 * unit, 2.4 * unit);
  context.beginPath();
  context.roundRect(cx - 2.6 * unit, top + 7.8 * unit, 5.2 * unit, 1.8 * unit, unit * 0.5);
  context.fill();
  context.restore();
}

/**
 * Draws a crown as shapes, the mark of the top 10% (same box as {@link drawCup}).
 *
 * @param context - Canvas.
 * @param cx - Centre x.
 * @param top - Top y.
 * @param size - Height, px.
 * @param color - Fill.
 */
export function drawCrown(
  context: CanvasRenderingContext2D,
  cx: number,
  top: number,
  size: number,
  color: string,
): void {
  const unit = size / 10;
  const base = top + 8.2 * unit;
  context.save();
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(cx - 4.4 * unit, base);
  context.lineTo(cx - 4.8 * unit, top + 2.6 * unit);
  context.lineTo(cx - 2.2 * unit, top + 5.2 * unit);
  context.lineTo(cx, top + 1.4 * unit);
  context.lineTo(cx + 2.2 * unit, top + 5.2 * unit);
  context.lineTo(cx + 4.8 * unit, top + 2.6 * unit);
  context.lineTo(cx + 4.4 * unit, base);
  context.closePath();
  context.fill();
  for (const [x, y] of [
    [cx - 4.8 * unit, top + 2.6 * unit],
    [cx, top + 1.4 * unit],
    [cx + 4.8 * unit, top + 2.6 * unit],
  ] as const) {
    context.beginPath();
    context.arc(x, y, 0.9 * unit, 0, 2 * Math.PI);
    context.fill();
  }
  context.beginPath();
  context.roundRect(cx - 4.4 * unit, base + 0.4 * unit, 8.8 * unit, 1.4 * unit, unit * 0.4);
  context.fill();
  context.restore();
}

function toneColor(frame: Readonly<ShareFrame>, palette: Readonly<SharePalette>): string {
  if (frame.tone === "ok") {
    return palette.ok;
  }
  return frame.tone === "bad" ? palette.bad : palette.text;
}

/**
 * Draws what every picture shares: game colour, paper card, game name and day, the result lines and the band with
 * the link.
 *
 * @param context - Canvas of {@link WIDTH} by {@link HEIGHT}.
 * @param frame - Texts of the frame.
 * @param palette - Colours and font.
 * @param side - Room kept free on each side of the result lines (for the mascot), px.
 */
export function drawFrame(
  context: CanvasRenderingContext2D,
  frame: Readonly<ShareFrame>,
  palette: Readonly<SharePalette>,
  side = 0,
): void {
  const family = palette.font;
  context.fillStyle = palette.game;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.save();
  context.beginPath();
  context.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  context.fillStyle = palette.paper;
  context.fill();
  context.clip();
  context.fillStyle = palette.text;
  context.fillRect(CARD.x, CARD.y + CARD.h - BAND, CARD.w, BAND);
  context.restore();
  context.beginPath();
  context.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  context.lineWidth = LINE;
  context.strokeStyle = palette.text;
  context.stroke();

  const rank = frame.leading ? undefined : frame.rank;
  const cupRoom = frame.leading || rank !== undefined ? 200 : 0;
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  context.fillStyle = palette.text;
  // A long name (Криллионер, its IT Edition) goes on two lines instead of running under the cup or the rank.
  const title = fitLines(context, frame.title, {
    family,
    max: 80,
    min: 48,
    twoMax: 56,
    twoMin: 34,
    weight: 900,
    width: CONTENT - cupRoom,
  });
  title.lines.forEach((line, index) => {
    const rise = (title.lines.length - 1 - index) * Math.round(title.size * 1.1);
    context.fillText(line, PAD, 172 - rise);
  });
  context.fillStyle = palette.muted;
  fitFont(context, frame.subtitle, {
    family,
    max: 38,
    min: 26,
    weight: 500,
    width: CONTENT - cupRoom,
  });
  context.fillText(frame.subtitle, PAD, 232);

  if (frame.leading) {
    const cx = WIDTH - PAD - 80;
    drawCup(context, cx, 92, 110, palette.accent);
    context.textAlign = "center";
    context.fillStyle = palette.accent;
    fitFont(context, frame.leaderLabel, { family, max: 28, min: 18, weight: 800, width: 190 });
    context.fillText(frame.leaderLabel, cx, 236);
  } else if (rank !== undefined) {
    const cx = WIDTH - PAD - 80;
    context.textAlign = "center";
    context.fillStyle = palette.accent;
    if (rank.crown) {
      drawCrown(context, cx, 92, 110, palette.accent);
      fitFont(context, rank.label, { family, max: 36, min: 18, weight: 800, width: 190 });
      context.fillText(rank.label, cx, 236);
    } else {
      // «Отличная работа!» is too wide for one line of the column: it goes on two.
      const label = fitLines(context, rank.label, {
        family,
        max: 56,
        min: 36,
        twoMax: 40,
        twoMin: 24,
        weight: 900,
        width: 190,
      });
      if (label.lines.length === 1) {
        context.fillText(rank.label, cx, 190);
      } else {
        label.lines.forEach((line, index) => {
          context.fillText(line, cx, 165 + index * Math.round(label.size * 1.15));
        });
      }
    }
  }

  context.textAlign = "center";
  const middle = WIDTH / 2;
  const lines = CONTENT - 2 * side;
  context.fillStyle = toneColor(frame, palette);
  fitFont(context, frame.headline, { family, max: 140, min: 64, weight: 900, width: lines });
  context.fillText(frame.headline, middle, 400);
  if (frame.caption !== "") {
    context.fillStyle = palette.text;
    fitFont(context, frame.caption, { family, max: 46, min: 28, weight: 800, width: lines });
    context.fillText(frame.caption, middle, 490);
  }
  if (frame.note !== "") {
    context.fillStyle = palette.muted;
    fitFont(context, frame.note, { family, max: 36, min: 24, weight: 500, width: lines });
    context.fillText(frame.note, middle, frame.caption === "" ? 490 : 542);
  }

  context.fillStyle = palette.paper;
  fitFont(context, frame.link, { family, max: 56, min: 32, weight: 800, width: CONTENT });
  context.fillText(frame.link, middle, CARD.y + CARD.h - BAND / 2 + 20);
}
