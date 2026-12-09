import type { LineArt } from "./types";

/** Pixels as a canvas returns them: RGBA, row by row. */
export interface Pixels {
  data: ArrayLike<number>;
  width: number;
  height: number;
}

const RED = 0.299;
const GREEN = 0.587;
const BLUE = 0.114;
const RGBA = 4;
/** Share of pixels kept as lines: the strongest edges only, so the result is line art and not a photo. */
const LINE_SHARE = 0.14;
/** Edges weaker than this never count, so a flat picture gives no lines. */
const MIN_EDGE = 48;

function grayOf(pixels: Readonly<Pixels>): Float32Array {
  const gray = new Float32Array(pixels.width * pixels.height);
  for (let index = 0; index < gray.length; index += 1) {
    const at = index * RGBA;
    const alpha = (pixels.data[at + 3] ?? 0) / 255;
    // Transparent parts count as white paper.
    const luma =
      RED * (pixels.data[at] ?? 0) +
      GREEN * (pixels.data[at + 1] ?? 0) +
      BLUE * (pixels.data[at + 2] ?? 0);
    gray[index] = luma * alpha + 255 * (1 - alpha);
  }
  return gray;
}

/**
 * Turns a picture into thin dark lines: grayscale, Sobel edge strength, then only the strongest edges stay. No
 * colours or tones survive, so a tile shows an outline rather than the photo.
 *
 * @param pixels - The picture's RGBA pixels.
 * @returns One bit per pixel, 1 on a line.
 */
export function lineArt(pixels: Readonly<Pixels>): LineArt {
  const { width, height } = pixels;
  const gray = grayOf(pixels);
  const at = (x: number, y: number): number => gray[y * width + x] ?? 0;
  const strength = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const gx =
        at(x + 1, y - 1) +
        2 * at(x + 1, y) +
        at(x + 1, y + 1) -
        at(x - 1, y - 1) -
        2 * at(x - 1, y) -
        at(x - 1, y + 1);
      const gy =
        at(x - 1, y + 1) +
        2 * at(x, y + 1) +
        at(x + 1, y + 1) -
        at(x - 1, y - 1) -
        2 * at(x, y - 1) -
        at(x + 1, y - 1);
      strength[y * width + x] = Math.hypot(gx, gy);
    }
  }
  const sorted = strength.toSorted();
  const cut = Math.max(MIN_EDGE, sorted[Math.floor(sorted.length * (1 - LINE_SHARE))] ?? 0);
  const bits = Array.from(strength, (value) => (value >= cut && value > 0 ? 1 : 0));
  return { bits, height, width };
}
