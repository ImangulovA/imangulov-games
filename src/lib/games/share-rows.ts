import { formatPlayTime } from "@/lib/game/timer";
import { leadCup } from "@/lib/results/lead";

const ROW = 5;

/**
 * Lays emoji cells out in rows of five, the way daily games share a result.
 *
 * @param cells - One emoji per step of the game.
 * @returns The rows, one per line.
 */
export function emojiRows(cells: ReadonlyArray<string>): string {
  const rows: Array<string> = [];
  for (let start = 0; start < cells.length; start += ROW) {
    rows.push(cells.slice(start, start + ROW).join(""));
  }
  return rows.join("\n");
}

const NEAR = 500;
const MIDDLE = 2000;
const FAR = 6000;

function square(distance: number): string {
  if (distance <= NEAR) {
    return "🟩";
  }
  if (distance <= MIDDLE) {
    return "🟨";
  }
  return distance <= FAR ? "🟧" : "🟥";
}

/**
 * Draws the flights of a day of «Куда летим?» the way the original shares them: one square per flight,
 * coloured by how close it landed to the mystery city; a plane for the flight that found it, a cross
 * at the end of a day that did not.
 *
 * @param dists - Distance to the mystery city after each flight, km.
 * @param won - Whether the city was found.
 * @returns One line of emoji, with no empty cells.
 */
export function flightSquares(dists: ReadonlyArray<number>, won: boolean): string {
  const cells = dists.map((distance, index) =>
    won && index === dists.length - 1 ? "✈️" : square(distance),
  );
  return `${cells.join("")}${won ? "" : "❌"}`;
}

const TRAIN_TIERS = new Map(
  Object.entries({
    beginner: "🟢",
    easy: "🟢",
    expert: "🔴",
    hard: "🟠",
    master: "⚫",
    medium: "🟡",
  }),
);
const BATTLESHIP_TIERS = new Map(
  Object.entries({
    beginner: "🟢",
    easy: "🟢",
    expert: "🔴",
    hard: "🟠",
    master: "🔴",
    medium: "🟡",
  }),
);

const NURIKABE_TIERS = new Map(Object.entries({ easy: "🟢", hard: "🟠", medium: "🟡" }));

/**
 * Picks the difficulty dot the original board games put in their share text (`TIER_EMOJI` in each
 * repo's `app/src/lib/game/index.js`; the two differ only for "master"). Troix (easy, medium, hard) uses the
 * Train Tracks dots.
 * repo's `app/src/lib/game/index.js`; the two differ only for "master"). Akari (easy, medium, hard) uses the same dots.
 * repo's `app/src/lib/game/index.js`; the two differ only for "master"). Nurikabe uses the same dots for
 * the three levels of its schedule.
 * repo's `app/src/lib/game/index.js`; the two differ only for "master"). Star Battle has only easy, medium and
 * hard, which read as in both.
 * repo's `app/src/lib/game/index.js`; the two differ only for "master"). Kakuro (easy, medium, hard; its sandbox has
 * no share text) takes the Train Tracks dots.
 *
 * @param game - Which board game.
 * @param tier - Difficulty of the day.
 * @returns The emoji, or "" for an unknown tier.
 */
export function tierEmoji(game: "battleships" | "train-tracks" | "troix", tier: string): string {
export function tierEmoji(game: "battleships" | "train-tracks" | "akari", tier: string): string {
export function tierEmoji(game: "battleships" | "train-tracks" | "nurikabe", tier: string): string {
  if (game === "nurikabe") {
    return NURIKABE_TIERS.get(tier) ?? "";
  }
export function tierEmoji(game: "battleships" | "train-tracks" | "star-battle", tier: string): string {
export function tierEmoji(game: "battleships" | "train-tracks" | "kakuro", tier: string): string {
  return (game === "battleships" ? BATTLESHIP_TIERS : TRAIN_TIERS).get(tier) ?? "";
}

/** Parts of a board game's share text. */
export interface BoardShare {
  /** Link to the game. */
  link: string;
  /** Day index. */
  day: number;
  /** Solved mark, such as `🚂✅`. */
  badge: string;
  /** Difficulty dot from {@link tierEmoji}. */
  tier: string;
  /** Grid size, such as `7×7`. */
  size: string;
  /** Play time in ms; left out when 0. */
  elapsedMs: number;
  /** Score such as `50/50`, if the game has one. */
  score?: string;
  /** Whether the player tops the table of the day so far. */
  leading: boolean;
}

/**
 * Builds the share text of Train Tracks, Battleships and Troix as the originals' `shareLine`
 * (`badge tier size · time · score`), plus a cup when the player is the fastest of the day so far.
 *
 * @param share - Parts of the text.
 * @returns Text to copy.
 */
export function boardShareText(share: Readonly<BoardShare>): string {
  const parts = [`${share.badge} ${share.tier} ${share.size}`.replaceAll(/\s+/gu, " ")];
  if (share.elapsedMs > 0) {
    parts.push(formatPlayTime(share.elapsedMs));
  }
  if (share.score !== undefined) {
    parts.push(share.score);
  }
  return `${share.link} #${String(share.day)}\n${parts.join(" · ")}${leadCup(share.leading)}`;
}
