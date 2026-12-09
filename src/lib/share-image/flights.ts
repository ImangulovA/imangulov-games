import { flightsWord } from "@/lib/games/route-image";
import { hubGame } from "@/lib/hub/games";

import { daySubtitle, joinNote, leaderLabel, shareLink, timeNote } from "./common";
import type { LegBucket, ShareCard } from "./types";

// The thresholds of the route picture's leg colours (`legColor` in src/lib/games/route-image.ts).
const NEAR = 500;
const MIDDLE = 2000;
const FAR = 6000;

/**
 * Sorts a flight by how close it landed to the mystery city.
 *
 * @param distance - Distance to the mystery city, km.
 * @returns The bucket.
 */
export function legBucket(distance: number): LegBucket {
  if (distance <= NEAR) {
    return "near";
  }
  if (distance <= MIDDLE) {
    return "warm";
  }
  return distance <= FAR ? "far" : "miss";
}

/**
 * The spoiler-free result picture of «Куда летим?»: a chain of flights coloured by closeness, no map, no names.
 *
 * @param input - What the day's result screen knows.
 * @param input.dayIndex - Day index.
 * @param input.dists - Distance to the mystery city after each flight, km.
 * @param input.won - Whether the city was found.
 * @param input.gaveUp - Whether the player gave up.
 * @param input.hints - Hints taken.
 * @param input.km - Total distance flown, km.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @returns The picture's data.
 */
export function flightsCard(input: {
  dayIndex: number;
  dists: ReadonlyArray<number>;
  won: boolean;
  gaveUp: boolean;
  hints: number;
  km: number;
  elapsedMs: number;
  leading: boolean;
}): ShareCard {
  const { dayIndex, dists, won, gaveUp, hints, km, elapsedMs, leading } = input;
  const game = hubGame("kuda-letim");
  const flights = `${String(dists.length)} ${flightsWord(dists.length)}`;
  let headline = flights;
  let caption = "Город найден";
  if (!won) {
    headline = gaveUp ? "Город не найден" : "Перелёты кончились";
    caption = flights;
  }
  return {
    mascot: { game: game.id, mood: won ? "good" : "bad" },
    fileName: `kuda-letim-${String(dayIndex)}.png`,
    frame: {
      caption,
      headline,
      leaderLabel: leaderLabel("ru"),
      leading,
      link: shareLink(game.path),
      note: joinNote([
        timeNote(elapsedMs, "ru"),
        `${km.toLocaleString("ru-RU")} км`,
        hints > 0 ? `подсказок: ${String(hints)}` : "",
      ]),
      subtitle: daySubtitle(game.anchor, dayIndex, "ru"),
      title: game.name,
      tone: won ? "ok" : "bad",
    },
    hero: {
      found: won,
      kind: "flights",
      legend: ["до 500 км", "до 2000 км", "до 6000 км", "дальше"],
      legs: dists.map((distance) => legBucket(distance)),
    },
  };
}
