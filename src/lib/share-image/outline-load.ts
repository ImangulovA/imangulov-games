import { fetchWikiImage } from "@/lib/game/wiki-image";

import { lineArt } from "./outline";
import type { LineArt, ShareCard } from "./types";

/** Size the outline is traced at: enough for thin lines on a tile of about 180px. */
const TRACE = 160;

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.addEventListener("load", () => {
      resolve(image);
    });
    image.addEventListener("error", () => {
      reject(new Error(`Picture failed: ${source}`));
    });
    image.src = source;
  });
}

/**
 * Traces the outline of one article picture, or null when it is missing, fails to load or taints the canvas.
 *
 * @param title - Wikipedia article title.
 * @returns The line art, or null for the plain tile.
 */
export async function outlineOf(title: string): Promise<LineArt | null> {
  try {
    const picture = await fetchWikiImage(title);
    if (picture === null) {
      return null;
    }
    const image = await loadImage(picture.source);
    const scale = Math.min(1, TRACE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) {
      return null;
    }
    context.drawImage(image, 0, 0, width, height);
    // Throws a SecurityError when the server did not allow the picture across origins.
    return lineArt(context.getImageData(0, 0, width, height));
  } catch {
    return null;
  }
}

/**
 * Adds the outlines of the day's article pictures to a Которыб picture; a picture that cannot be read keeps the
 * plain tile.
 *
 * @param card - The picture from `kotorybCard`.
 * @param titles - Article titles in the order of the tiles.
 * @returns The picture with outlines.
 */
export async function withOutlines(
  card: Readonly<ShareCard>,
  titles: ReadonlyArray<string>,
): Promise<ShareCard> {
  if (card.hero.kind !== "kotoryb") {
    return card;
  }
  const outlines = await Promise.all(titles.map((title) => outlineOf(title)));
  return { ...card, hero: { ...card.hero, outlines } };
}
