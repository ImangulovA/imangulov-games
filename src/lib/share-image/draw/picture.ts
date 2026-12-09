import type { Box } from "../canvas";
import type { LineArt } from "../types";

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/iu;

function rgbOf(color: string): readonly [number, number, number] {
  const match = HEX.exec(color.trim());
  if (match === null) {
    return [0, 0, 0];
  }
  return [
    Number.parseInt(match[1] ?? "0", 16),
    Number.parseInt(match[2] ?? "0", 16),
    Number.parseInt(match[3] ?? "0", 16),
  ];
}

/**
 * Draws line art in one colour, scaled to fit a box and centred in it.
 *
 * @param context - Canvas.
 * @param art - The line art.
 * @param box - Where to fit it.
 * @param color - Line colour, `#rrggbb`.
 */
export function drawOutline(
  context: CanvasRenderingContext2D,
  art: Readonly<LineArt>,
  box: Readonly<Box>,
  color: string,
): void {
  const canvas = document.createElement("canvas");
  canvas.width = art.width;
  canvas.height = art.height;
  const small = canvas.getContext("2d");
  if (small === null) {
    return;
  }
  const image = small.createImageData(art.width, art.height);
  const [red, green, blue] = rgbOf(color);
  art.bits.forEach((bit, index) => {
    if (bit === 1) {
      image.data[index * 4] = red;
      image.data[index * 4 + 1] = green;
      image.data[index * 4 + 2] = blue;
      image.data[index * 4 + 3] = 255;
    }
  });
  small.putImageData(image, 0, 0);
  const scale = Math.min(box.w / art.width, box.h / art.height);
  const w = art.width * scale;
  const h = art.height * scale;
  context.drawImage(canvas, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
}

/**
 * Draws a picture scaled to fit a box, centred across and standing on the bottom of the box.
 *
 * @param context - Canvas.
 * @param image - A loaded picture.
 * @param box - Where to fit it.
 */
export function drawPicture(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource & { width: number; height: number },
  box: Readonly<Box>,
): void {
  const scale = Math.min(box.w / image.width, box.h / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  context.drawImage(image, box.x + (box.w - w) / 2, box.y + box.h - h, w, h);
}
