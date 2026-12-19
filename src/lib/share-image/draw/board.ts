import type { Box, SharePalette } from "../canvas";
import type { BoardHero } from "../types";

const CLUE = 0.8;
const MAX_CELL = 80;
const FLEET_ROOM = 130;

function drawExit(
  context: CanvasRenderingContext2D,
  exit: BoardHero["exits"][number],
  grid: { left: number; top: number; cell: number },
  color: string,
): void {
  const [row, col, side] = exit;
  const { left, top, cell } = grid;
  const cx = left + col * cell + cell / 2;
  const cy = top + row * cell + cell / 2;
  const half = cell / 2;
  const size = cell * 0.28;
  // Unit step from the entrance edge into the board.
  const inward: Record<typeof side, { dx: number; dy: number }> = {
    E: { dx: -1, dy: 0 },
    N: { dx: 0, dy: 1 },
    S: { dx: 0, dy: -1 },
    W: { dx: 1, dy: 0 },
  };
  const { dx, dy } = inward[side];
  const x = cx - dx * half;
  const y = cy - dy * half;
  context.beginPath();
  context.moveTo(x + dx * size, y + dy * size);
  context.lineTo(x - dy * size - dx * size * 0.2, y + dx * size - dy * size * 0.2);
  context.lineTo(x + dy * size - dx * size * 0.2, y - dx * size - dy * size * 0.2);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

/**
 * Draws the empty board of Train Tracks, Battleships or Nurikabe with its public clues: row and column numbers, the
 * track entrances, the fleet as lengths or the numbers inside the grid; never the solution or the given pieces.
 *
 * @param context - Canvas.
 * @param hero - Board size and public clues.
 * @param box - Where to draw.
 * @param palette - Colours and font.
 */
export function drawBoard(
  context: CanvasRenderingContext2D,
  hero: Readonly<BoardHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const room = hero.kind === "fleet" ? FLEET_ROOM : 0;
  const edge = hero.kind === "islands" ? 0 : CLUE;
  const cell = Math.min(MAX_CELL, box.w / (hero.cols + edge), (box.h - room) / (hero.rows + edge));
  const width = (hero.cols + edge) * cell;
  const height = (hero.rows + edge) * cell;
  const left = box.x + (box.w - width) / 2 + edge * cell;
  const top = box.y + (box.h - room - height) / 2 + edge * cell;
  const fill = hero.kind === "fleet" ? palette.game : palette.paper;
  context.fillStyle = fill;
  context.fillRect(left, top, hero.cols * cell, hero.rows * cell);
  context.strokeStyle = palette.border;
  context.lineWidth = 2;
  for (let index = 1; index < hero.cols; index += 1) {
    context.beginPath();
    context.moveTo(left + index * cell, top);
    context.lineTo(left + index * cell, top + hero.rows * cell);
    context.stroke();
  }
  for (let index = 1; index < hero.rows; index += 1) {
    context.beginPath();
    context.moveTo(left, top + index * cell);
    context.lineTo(left + hero.cols * cell, top + index * cell);
    context.stroke();
  }
  context.strokeStyle = palette.text;
  context.lineWidth = 5;
  context.strokeRect(left, top, hero.cols * cell, hero.rows * cell);

  context.fillStyle = palette.text;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `800 ${String(Math.round(cell * 0.5))}px ${palette.font}`;
  hero.colClues.forEach((clue, index) => {
    context.fillText(String(clue), left + index * cell + cell / 2, top - (CLUE * cell) / 2);
  });
  hero.rowClues.forEach((clue, index) => {
    context.fillText(String(clue), left - (CLUE * cell) / 2, top + index * cell + cell / 2);
  });
  for (const [row, col, number] of hero.numbers ?? []) {
    context.fillText(String(number), left + col * cell + cell / 2, top + row * cell + cell / 2);
  }
  context.textBaseline = "alphabetic";

  for (const exit of hero.exits) {
    drawExit(context, exit, { cell, left, top }, palette.accent);
  }

  if (hero.kind === "fleet") {
    drawFleet(context, hero, { x: box.x, y: box.y + box.h - room, w: box.w, h: room }, palette);
  }
}

function drawFleet(
  context: CanvasRenderingContext2D,
  hero: Readonly<BoardHero>,
  box: Readonly<Box>,
  palette: Readonly<SharePalette>,
): void {
  const unit = 30;
  const gap = 4;
  const shipGap = 26;
  const widths = hero.fleet.map((size) => size * unit + (size - 1) * gap);
  const total = widths.reduce((sum, width) => sum + width, 0) + shipGap * (widths.length - 1);
  const scale = Math.min(1, box.w / Math.max(1, total));
  context.textAlign = "center";
  context.fillStyle = palette.muted;
  context.font = `500 30px ${palette.font}`;
  context.fillText(hero.fleetLabel, box.x + box.w / 2, box.y + 54);
  let x = box.x + (box.w - total * scale) / 2;
  const y = box.y + 76;
  hero.fleet.forEach((size, index) => {
    for (let part = 0; part < size; part += 1) {
      context.beginPath();
      context.roundRect(x + part * (unit + gap) * scale, y, unit * scale, unit, 8);
      context.fillStyle = palette.text;
      context.fill();
    }
    x += ((widths[index] ?? 0) + shipGap) * scale;
  });
}
