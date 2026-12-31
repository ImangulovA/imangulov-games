import { describe, expect, it } from "vitest";

import { hubEntryOf, PROMPTS_PER_MODE } from "@/components/games/krillioner/hub-days";
import { newModeState } from "@/lib/games/krillioner";
import type { ModeState } from "@/lib/games/krillioner";
import {
  GAME_TAGS,
  gamesOfTag,
  HUB_GAMES,
  hubGamesIn,
  RETIRED_GAMES,
  TAG_WORDS,
  tagsOf,
  withTag,
} from "@/lib/hub/games";
import type { GameTag } from "@/lib/hub/games";
import { EN_GAMES } from "@/lib/lang";

const ids = (tag: GameTag | null): Array<string> =>
  gamesOfTag(HUB_GAMES, tag).map((game) => game.id);

/**
 * A closed prompt with only its money set; the hub reads nothing else.
 *
 * @param rub - Money of the prompt.
 * @returns The closed prompt.
 */
function closed(rub: number): ModeState["answers"][number] {
  return { canonical: "", golden: false, raw: "", rub, share: null, source: "list", step: 0 };
}

/**
 * A mode played through its last prompt.
 *
 * @param rubs - Money of each prompt.
 * @returns The state.
 */
function done(rubs: ReadonlyArray<number>): ModeState {
  return { ...newModeState(), answers: rubs.map((rub) => closed(rub)), qi: PROMPTS_PER_MODE };
}

describe("kinds of games on the hub", () => {
  it("gives every game at least one known kind, without repeats", () => {
    for (const game of HUB_GAMES) {
      expect(game.tags.length, game.id).toBeGreaterThan(0);
      expect(new Set(game.tags).size, game.id).toBe(game.tags.length);
      for (const tag of game.tags) {
        expect(GAME_TAGS).toContain(tag);
      }
    }
  });

  it("has words for every kind in both languages", () => {
    for (const lang of ["ru", "en"] as const) {
      for (const tag of GAME_TAGS) {
        expect(TAG_WORDS[lang][tag].card).not.toBe("");
        expect(TAG_WORDS[lang][tag].group).not.toBe("");
        expect(TAG_WORDS[lang][tag].add).not.toBe("");
      }
    }
  });

  it("offers all three kinds on both hubs", () => {
    expect(tagsOf(HUB_GAMES)).toEqual(["logic", "word", "trivia"]);
    expect(tagsOf(HUB_GAMES.filter((game) => EN_GAMES.has(game.id)))).toEqual([
      "logic",
      "word",
      "trivia",
    ]);
  });

  it("filters by kind, a game of two kinds in both", () => {
    expect(ids(null)).toHaveLength(HUB_GAMES.length);
    expect(ids("word")).toContain("akrosstih");
    expect(ids("trivia")).toContain("akrosstih");
    expect(ids("trivia")).toContain("krillioner");
    expect(ids("logic")).not.toContain("krugozor");
  });

  it("adds a kind's games to the ticked ones once, keeping the order of the ticks", () => {
    const games = [
      { id: "a", tags: ["logic"] as const },
      { id: "b", tags: ["word", "trivia"] as const },
      { id: "c", tags: ["trivia"] as const },
    ];
    expect(withTag(["a"], games, "trivia")).toEqual(["a", "b", "c"]);
    expect(withTag(["c", "a"], games, "trivia")).toEqual(["c", "a", "b"]);
    expect(withTag(["a"], games, "logic")).toEqual(["a"]);
  });

  it("marks only the two «Кто хочет стать криллионером?» games as new", () => {
    expect(HUB_GAMES.filter((game) => game.isNew).map((game) => game.id)).toEqual([
      "krillioner-it",
      "krillioner",
    ]);
  });

  it("puts the new games first (IT Edition, then the main one), then the author's picks Кругозор and Акросстих", () => {
    expect(HUB_GAMES.slice(0, 4).map((game) => game.id)).toEqual([
      "krillioner-it",
      "krillioner",
      "krugozor",
      "akrosstih",
    ]);
    expect(HUB_GAMES.filter((game) => game.isPick === true).map((game) => game.id)).toEqual([
      "krugozor",
      "akrosstih",
    ]);
  });
});

describe("«Кто хочет стать криллионером?» days on the hub", () => {
  it("reads an unopened day as none", () => {
    expect(hubEntryOf({ common: null, rare: null }, "ru")).toBeNull();
  });

  it("reads a day with one mode begun as started", () => {
    expect(hubEntryOf({ common: null, rare: newModeState() }, "ru")).toEqual({
      finished: false,
      state: null,
      summary: "",
    });
  });

  it("reads a day with both modes through as finished, with the money of both", () => {
    const rare = done([100, 200, 300, 500, 1000, 2000, 4000]);
    const common = done([1_000_000, 0, 0, 0, 0, 0, 0]);
    const entry = hubEntryOf({ common, rare }, "ru");
    expect(entry?.finished).toBe(true);
    // Rare: 100+200+300+500+1000+2000+4000 = 8 100; common: 7 000 000 - 1 000 000 = 6 000 000.
    expect(entry?.summary.replaceAll(/\s/gu, " ")).toBe("8 100 ₽ / 6 000 000 ₽");
  });

  it("keeps retired games off the hub list and on the games archive page", () => {
    expect(RETIRED_GAMES.map((game) => game.id)).toEqual(["kotoryb"]);
    for (const lang of ["ru", "en"] as const) {
      expect(hubGamesIn(lang).some((game) => game.retired === true)).toBe(false);
    }
    expect(hubGamesIn("en").every((game) => EN_GAMES.has(game.id))).toBe(true);
    expect(hubGamesIn("ru").length + RETIRED_GAMES.length).toBe(HUB_GAMES.length);
  });
});
