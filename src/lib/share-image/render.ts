import { drawFrame, HEIGHT, HERO, WIDTH } from "./canvas";
import type { SharePalette } from "./canvas";
import { drawAcrostic } from "./draw/acrostic";
import { drawAnagram } from "./draw/anagram";
import { drawBoard } from "./draw/board";
import { drawFlights } from "./draw/flights";
import { drawKotoryb } from "./draw/kotoryb";
import { drawKrugozor } from "./draw/krugozor";
import type { ShareCard } from "./types";

const FONT_WEIGHTS = [500, 800, 900];
const FONT_SAMPLE = "Кругозор Day 0123456789";

/**
 * Reads the picture colours and font from the design tokens of the page around an element.
 *
 * @param element - Any element inside the game page.
 * @param gameColor - CSS colour value of the game, such as `var(--pb-game-krugozor)`.
 * @returns The palette.
 */
export function paletteOf(element: Element, gameColor: string): SharePalette {
  const style = getComputedStyle(element);
  const token = (name: string): string => style.getPropertyValue(name).trim();
  const game = /^var\((--[\w-]+)\)$/u.exec(gameColor)?.[1];
  return {
    accent: token("--pb-accent"),
    bad: token("--pb-bad"),
    border: token("--pb-border"),
    font: token("--pb-font"),
    game: game === undefined ? gameColor : token(game),
    muted: token("--pb-muted"),
    ok: token("--pb-ok"),
    onAccent: token("--pb-on-accent") === "" ? token("--pb-paper") : token("--pb-on-accent"),
    paper: token("--pb-paper"),
    surface: token("--pb-surface"),
    text: token("--pb-text"),
    tint: token("--pb-tint"),
  };
}

/**
 * Waits for the site font in every weight the picture uses. A face that fails to load is skipped:
 * the picture is then drawn in the fallback font rather than not at all.
 *
 * @param family - CSS font family list.
 */
async function fontsReady(family: string): Promise<void> {
  await Promise.allSettled(
    FONT_WEIGHTS.map((weight) =>
      document.fonts.load(`${String(weight)} 40px ${family}`, FONT_SAMPLE),
    ),
  );
  await document.fonts.ready;
}

/**
 * Draws a result picture once the site fonts are loaded.
 *
 * @param card - What to draw.
 * @param palette - Colours and font.
 * @returns The PNG.
 */
export async function renderShareImage(
  card: Readonly<ShareCard>,
  palette: Readonly<SharePalette>,
): Promise<Blob> {
  await fontsReady(palette.font);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (context === null) {
    throw new Error("No 2D canvas");
  }
  drawFrame(context, card.frame, palette);
  const hero = card.hero;
  if (hero.kind === "krugozor") {
    drawKrugozor(context, hero, HERO, palette);
  } else if (hero.kind === "flights") {
    drawFlights(context, hero, HERO, palette);
  } else if (hero.kind === "acrostic") {
    drawAcrostic(context, hero, HERO, palette);
  } else if (hero.kind === "kotoryb") {
    drawKotoryb(context, hero, HERO, palette);
  } else if (hero.kind === "anagram") {
    drawAnagram(context, hero, HERO, palette);
  } else {
    drawBoard(context, hero, HERO, palette);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error("Canvas gave no PNG"));
      } else {
        resolve(blob);
      }
    }, "image/png");
  });
}
