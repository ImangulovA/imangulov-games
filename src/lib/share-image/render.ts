import { mascotPoses } from "@/lib/hub/mascots";

import { drawFrame, HEIGHT, HERO, SIDE, WIDTH } from "./canvas";
import type { Box, SharePalette } from "./canvas";
import { drawAcrostic, drawAcrosticMascot } from "./draw/acrostic";
import { drawAnagram } from "./draw/anagram";
import { drawBoard } from "./draw/board";
import { drawFlights, flightsHeight } from "./draw/flights";
import { drawKotoryb } from "./draw/kotoryb";
import { drawKrillioner, drawKrillionerRows } from "./draw/krillioner";
import { drawKrugozor } from "./draw/krugozor";
import { drawPicture } from "./draw/picture";
import type { ShareCard, ShareMascot } from "./types";

const FONT_WEIGHTS = [500, 800, 900];
const FONT_SAMPLE = "Кругозор Day 0123456789";
/** Room kept free on each side of the result lines when the mascot stands beside them. */
const SIDE_ROOM = 180;
/** Smallest height worth drawing the mascot at in the middle of «Куда летим?». */
const MIN_MASCOT = 180;

/**
 * Reads the picture colours and font from the design tokens of the page around an element. Share pictures are always
 * light, also on the dark theme: the page is switched to light for the moment of reading (synchronously, so nothing
 * is painted in between) and switched back.
 *
 * @param element - Any element inside the game page.
 * @param gameColor - CSS colour value of the game, such as `var(--pb-game-krugozor)`.
 * @returns The palette.
 */
export function paletteOf(element: Element, gameColor: string): SharePalette {
  const root = document.documentElement;
  const theme = root.dataset.theme;
  root.dataset.theme = "light";
  try {
    return lightPaletteOf(element, gameColor);
  } finally {
    if (theme === undefined) {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = theme;
    }
  }
}

function lightPaletteOf(element: Element, gameColor: string): SharePalette {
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
 * Loads the mascot picture of a card, or null when the card has none or the picture fails to load.
 *
 * @param mascot - Game and mood.
 * @returns The loaded picture.
 */
async function loadMascot(mascot: ShareMascot | undefined): Promise<HTMLImageElement | null> {
  const poses = mascot === undefined ? null : mascotPoses(mascot.game);
  if (mascot === undefined || poses === null) {
    return null;
  }
  const image = new Image();
  image.src = poses[mascot.mood];
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/**
 * Draws the middle of a picture with the mascot: in place of the empty board of Train Tracks and Battleships, beside
 * the article outline of Акросстих, above the flights, and beside the result lines elsewhere.
 *
 * @param context - Canvas.
 * @param card - What to draw.
 * @param palette - Colours and font.
 * @param mascot - The loaded mascot picture.
 */
function drawWithMascot(
  context: CanvasRenderingContext2D,
  card: Readonly<ShareCard>,
  palette: Readonly<SharePalette>,
  mascot: HTMLImageElement,
): void {
  const hero = card.hero;
  if (
    hero.kind === "tracks" ||
    hero.kind === "fleet" ||
    hero.kind === "grid" ||
    hero.kind === "akari" ||
    hero.kind === "islands" ||
    hero.kind === "stars" ||
    hero.kind === "kakuro"
  ) {
    drawFrame(context, card.frame, palette);
    drawPicture(context, mascot, { ...HERO, h: HERO.h - 20 });
  } else if (hero.kind === "acrostic") {
    drawFrame(context, card.frame, palette);
    drawAcrosticMascot(context, hero, HERO, palette, mascot);
  } else if (hero.kind === "flights" && HERO.h - flightsHeight(hero) >= MIN_MASCOT) {
    drawFrame(context, card.frame, palette);
    const below = flightsHeight(hero);
    const top: Box = { ...HERO, h: HERO.h - below };
    drawPicture(context, mascot, top);
    drawFlights(context, hero, { ...HERO, h: below, y: HERO.y + HERO.h - below }, palette);
  } else {
    drawFrame(context, card.frame, palette, SIDE_ROOM);
    drawPicture(context, mascot, SIDE);
    drawHero(context, card, palette);
  }
}

/**
 * Draws the game's own middle of a picture, without the mascot.
 *
 * @param context - Canvas.
 * @param card - What to draw.
 * @param palette - Colours and font.
 */
function drawHero(
  context: CanvasRenderingContext2D,
  card: Readonly<ShareCard>,
  palette: Readonly<SharePalette>,
): void {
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
  } else if (hero.kind === "krillioner") {
    drawKrillioner(context, hero, HERO, palette);
  } else if (hero.kind === "krillioner-rows") {
    drawKrillionerRows(context, hero, HERO, palette);
  } else {
    drawBoard(context, hero, HERO, palette);
  }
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
  const mascot = await loadMascot(card.mascot);
  if (mascot === null) {
    drawFrame(context, card.frame, palette);
    drawHero(context, card, palette);
  } else {
    drawWithMascot(context, card, palette, mascot);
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
