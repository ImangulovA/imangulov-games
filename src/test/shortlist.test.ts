import { describe, expect, it } from "vitest";

import { HUB_GAMES } from "@/lib/hub/games";
import {
  emptyShortlistPrefs,
  playedEnough,
  SHORTLIST_MIN_DAYS,
  shortlistOf,
  withPicked,
  withToggled,
} from "@/lib/hub/shortlist";

const PLAYED = new Map([
  ["anagramma", SHORTLIST_MIN_DAYS + 4],
  ["battleships", SHORTLIST_MIN_DAYS],
  ["train-tracks", SHORTLIST_MIN_DAYS - 1],
]);
const played = (game: { id: string }): number => PLAYED.get(game.id) ?? 0;
const NEW_GAMES = HUB_GAMES.filter((game) => game.isNew).map((game) => game.id);
const AUTO = playedEnough(HUB_GAMES, played);

describe("hub «Мои игры»", () => {
  it("takes games played on at least SHORTLIST_MIN_DAYS days, in hub order", () => {
    expect(AUTO).toEqual(["battleships", "anagramma"]);
  });

  it("includes the games marked new by default, and the checklist can untick them", () => {
    expect(NEW_GAMES.length).toBeGreaterThan(0);
    expect(shortlistOf(HUB_GAMES, AUTO, emptyShortlistPrefs())).toEqual([
      ...NEW_GAMES,
      "battleships",
      "anagramma",
    ]);
    const kept = NEW_GAMES.slice(1);
    const prefs = withPicked(emptyShortlistPrefs(), HUB_GAMES, AUTO, [...kept, "anagramma"]);
    expect(prefs.removed).toEqual([NEW_GAMES[0], "battleships"]);
    expect(shortlistOf(HUB_GAMES, AUTO, prefs)).toEqual([...kept, "anagramma"]);
  });

  it("adds ticked games, and a game played enough later still joins by itself", () => {
    const prefs = withPicked(emptyShortlistPrefs(), HUB_GAMES, AUTO, [
      ...NEW_GAMES,
      "kotoryb",
      "anagramma",
    ]);
    expect(prefs).toEqual({ added: ["kotoryb"], on: false, removed: ["battleships"] });
    expect(shortlistOf(HUB_GAMES, [...AUTO, "train-tracks"], prefs)).toEqual([
      ...NEW_GAMES,
      "train-tracks",
      "kotoryb",
      "anagramma",
    ]);
  });

  it("keeps the changes of games outside the checklist (the other language)", () => {
    const english = HUB_GAMES.filter((game) => ["train-tracks", "battleships"].includes(game.id));
    const before = { added: ["kotoryb"], on: true, removed: ["anagramma"] };
    expect(withPicked(before, english, [], ["battleships"])).toEqual({
      added: ["kotoryb", "battleships"],
      on: true,
      removed: ["anagramma"],
    });
  });

  it("the heart puts one game in and takes it out, the rest of the list unchanged", () => {
    const base = shortlistOf(HUB_GAMES, AUTO, emptyShortlistPrefs());
    const liked = withToggled(emptyShortlistPrefs(), HUB_GAMES, AUTO, "kotoryb");
    expect(liked).toEqual({ added: ["kotoryb"], on: false, removed: [] });
    expect(shortlistOf(HUB_GAMES, AUTO, liked)).toEqual(
      HUB_GAMES.flatMap((game) => ([...base, "kotoryb"].includes(game.id) ? [game.id] : [])),
    );
    expect(withToggled(liked, HUB_GAMES, AUTO, "kotoryb")).toEqual(emptyShortlistPrefs());
    const unliked = withToggled({ ...liked, on: true }, HUB_GAMES, AUTO, "battleships");
    expect(unliked).toEqual({ added: ["kotoryb"], on: true, removed: ["battleships"] });
    expect(withToggled(unliked, HUB_GAMES, AUTO, "battleships")).toEqual({ ...liked, on: true });
  });
});
