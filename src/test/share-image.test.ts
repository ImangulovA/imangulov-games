import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { kotorybElapsed } from "@/lib/game/kotoryb-time";
import { kotorybDayResult } from "@/lib/game/others";
import { emptyRecord } from "@/lib/game/player";
import type { DayRecord } from "@/lib/game/player";
import type { PlayTimer } from "@/lib/game/timer";
import { acrosticDaySchema, newAcrosticState } from "@/lib/games/acrostic";
import { anagramDaySchema, newAnagramState } from "@/lib/games/anagram";
import { fleetDaySchema } from "@/lib/games/battleships";
import { krugozorDaySchema, newKrugozorState } from "@/lib/games/krugozor";
import { trackDaySchema } from "@/lib/games/train-tracks";
import { hubGame } from "@/lib/hub/games";
import { kotorybFromLegacy, kotorybToLegacy } from "@/lib/legacy/kotoryb";
import { acrosticCard } from "@/lib/share-image/acrostic";
import { anagramCard, anagramHelp } from "@/lib/share-image/anagram";
import { fleetCard, tracksCard } from "@/lib/share-image/boards";
import { daySubtitle, shareLink, timeNote } from "@/lib/share-image/common";
import { flightsCard, legBucket } from "@/lib/share-image/flights";
import { kotorybCard } from "@/lib/share-image/kotoryb";
import { krugozorCard } from "@/lib/share-image/krugozor";
import { wikiTitleOf } from "@/lib/share-image/outline-load";
import { lineArt } from "@/lib/share-image/outline";
import type { Pixels } from "@/lib/share-image/outline";
import type { ShareCard } from "@/lib/share-image/types";

/**
 * Reads a day file as text.
 *
 * @param game - Folder under public/games.
 * @param index - Day index.
 * @returns The file's text.
 */
function dayText(game: string, index: number): string {
  return readFileSync(`public/games/${game}/day${String(index)}.json`, "utf8");
}

/**
 * Words of four letters or more, the size an answer or a name has.
 *
 * @param text - Any text.
 * @returns Lower-case words.
 */
function wordsOf(text: string): Array<string> {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 4);
}

/**
 * Words of the day data that the picture shows, apart from the game name in the title.
 *
 * @param card - The picture.
 * @param source - Text of the day data.
 * @returns Leaked words; empty when the picture is clean.
 */
function leaked(card: Readonly<ShareCard>, source: string): Array<string> {
  const { frame } = card;
  const shown = [
    frame.headline,
    frame.caption,
    frame.note,
    frame.subtitle,
    frame.leaderLabel,
    frame.link,
    JSON.stringify({ ...card.hero, kind: "" }).replaceAll(/"[^"]*":/gu, ""),
  ].join(" ");
  const words = new Set(wordsOf(shown));
  const title = new Set(wordsOf(frame.title));
  // Keys and nulls of the JSON and numbers (dates, counts) are not content.
  const content = wordsOf(source.replaceAll(/"[^"]*":/gu, "")).filter(
    (word) => word !== "null" && !/^\d+$/u.test(word),
  );
  return [...new Set(content)].filter((word) => words.has(word) && !title.has(word));
}

describe("share picture frame", () => {
  it("builds the day line as the game header does", () => {
    expect(daySubtitle({ day: 4, month: 11, year: 2026 }, 5, "ru")).toBe(
      "День 5 · 9 декабря 2026 г.",
    );
    expect(daySubtitle({ day: 5, month: 6, year: 2026 }, 1, "en")).toBe("Day 1 · July 6, 2026");
  });

  it("prints the link without scheme and final slash", () => {
    expect(shareLink("/krugozor/")).toBe("imangulov.uk/krugozor");
    expect(shareLink(hubGame("kotoryb").path)).toBe("imangulov.uk/ru-catfishing");
  });

  it("shows time only when the timer saw the day", () => {
    expect(timeNote(0, "ru")).toBe("");
    expect(timeNote(247_000, "ru")).toBe("время 4:07");
    expect(timeNote(65_000, "en")).toBe("time 1:05");
  });
});

describe("Кругозор picture", () => {
  const text = dayText("krugozor", 1);
  const day = krugozorDaySchema.parse(JSON.parse(text));
  const state = newKrugozorState(day);
  state.quizzes.forEach((quiz, index) => {
    quiz.done = true;
    quiz.hearts = index === 0 ? 1 : 0;
    quiz.ok = index === 0 ? { "0": true, "1": true } : {};
  });

  it("counts orbs and hearts left per quiz, with its title", () => {
    const card = krugozorCard({ day, dayIndex: 1, leading: true, state });
    expect(card.frame.headline).toMatch(/^\d+ из 12$/u);
    expect(card.frame.leading).toBe(true);
    expect(card.hero.kind).toBe("krugozor");
    if (card.hero.kind === "krugozor") {
      expect(card.hero.rows).toHaveLength(day.puzzles.length);
      expect(card.hero.rows[0]?.hearts).toBe(1);
      expect(card.hero.rows[0]?.title).toBe(day.puzzles[0]?.title);
    }
    expect(card.frame.link).toBe("imangulov.uk/krugozor");
  });

  it("names no card or answer, only quiz titles", () => {
    const card = krugozorCard({ day, dayIndex: 1, leading: false, state });
    // Titles are on the picture on purpose, as in the game before a quiz is opened.
    const titles = new Set(wordsOf(day.puzzles.map((quiz) => quiz.title).join(" ")));
    expect(leaked(card, text).filter((word) => !titles.has(word))).toEqual([]);
  });
});

describe("Куда летим? picture", () => {
  it("sorts flights by the route picture thresholds", () => {
    expect([0, 500, 501, 2000, 2001, 6000, 6001].map((km) => legBucket(km))).toEqual([
      "near",
      "near",
      "warm",
      "warm",
      "far",
      "far",
      "miss",
    ]);
  });

  it("states the outcome without naming the city", () => {
    const base = {
      dayIndex: 3,
      dists: [4000, 900, 0],
      elapsedMs: 0,
      hints: 1,
      km: 12_345,
      leading: false,
    };
    const won = flightsCard({ ...base, gaveUp: false, won: true });
    expect(won.frame.headline).toBe("3 перелёта");
    expect(won.frame.caption).toBe("Город найден");
    expect(won.frame.note).toBe("12 345 км · подсказок: 1");
    const gaveUp = flightsCard({ ...base, gaveUp: true, won: false });
    expect(gaveUp.frame.headline).toBe("Город не найден");
    expect(gaveUp.frame.tone).toBe("bad");
    const out = flightsCard({ ...base, gaveUp: false, won: false });
    expect(out.frame.headline).toBe("Перелёты кончились");
    expect(Object.keys(won.hero).toSorted()).toEqual(["found", "kind", "legend", "legs"]);
  });
});

describe("Акросстих picture", () => {
  const text = dayText("acrosstikh", 5);
  const day = acrosticDaySchema.parse(JSON.parse(text));
  const letters = day.clues.reduce((sum, clue) => sum + clue.cells.length, 0);

  it("shows the time of a solved day and the letters of a given-up one", () => {
    const solved = acrosticCard({
      day,
      dayIndex: 5,
      elapsedMs: 247_000,
      leading: false,
      state: {
        ...newAcrosticState(),
        how: day.clues.map((_clue, index) => (index === 0 ? "gave" : "type")),
      },
    });
    expect(solved.frame.headline).toBe("4:07");
    if (solved.hero.kind === "acrostic") {
      expect(solved.hero.marks[0]).toBe("given");
      expect(solved.hero.marks[1]).toBe("typed");
    }
    const gaveUp = acrosticCard({
      day,
      dayIndex: 5,
      elapsedMs: 0,
      leading: false,
      state: { ...newAcrosticState(), gaveUp: true, knownBeforeGiveUp: 7 },
    });
    expect(gaveUp.frame.headline).toBe(`7 из ${String(letters)}`);
    expect(solved.mascot).toEqual({ game: "akrosstih", mood: "good" });
    expect(gaveUp.mascot).toEqual({ game: "akrosstih", mood: "bad" });
  });

  it("reads the source article title out of its address", () => {
    expect(wikiTitleOf(day.source?.url ?? "")).toBe(
      decodeURIComponent((day.source?.url ?? "").split("/wiki/")[1] ?? "").replaceAll("_", " "),
    );
    expect(
      wikiTitleOf(
        "https://ru.wikipedia.org/wiki/%D0%9E%D0%B7%D0%B5%D1%80%D0%BE_%D0%91%D0%B0%D0%B9%D0%BA%D0%B0%D0%BB",
      ),
    ).toBe("Озеро Байкал");
    expect(wikiTitleOf("https://example.com/wiki/X")).toBeNull();
    expect(wikiTitleOf("not a url")).toBeNull();
  });

  it("keeps the shape of the fact but none of its letters", () => {
    const card = acrosticCard({
      day,
      dayIndex: 5,
      elapsedMs: 1000,
      leading: false,
      state: newAcrosticState(),
    });
    expect(leaked(card, text)).toEqual([]);
    const shown = card.hero.kind === "acrostic" ? card.hero.words.flat().join("") : "";
    expect(shown).not.toBe("");
    expect(shown).not.toMatch(/[А-Яа-яЁё]/u);
  });
});

describe("Которыб picture", () => {
  const record: DayRecord = {
    ...emptyRecord(true),
    elapsedMs: 190_000,
    guesses: ["кот", "", "рыба", "", "", "", "", "", "", "Пушкин"],
    results: ["win", "skip", "lose", "half", "win", "win", "win", "win", "win", "win"],
  };

  it("shows score, verdict and time", () => {
    const card = kotorybCard({ dayIndex: 200, leading: false, record });
    expect(card.frame.headline).toBe("7,5 из 10");
    expect(card.frame.note).toBe("время 3:10");
    expect(card.frame.link).toBe("imangulov.uk/kotoryb");
    const old = kotorybCard({
      dayIndex: 200,
      leading: false,
      record: { ...record, elapsedMs: undefined },
    });
    expect(old.frame.note).toBe("");
  });

  it("carries no guesses", () => {
    const card = kotorybCard({ dayIndex: 200, leading: false, record });
    expect(leaked(card, record.guesses.join(" "))).toEqual([]);
    expect(JSON.stringify(card)).not.toContain("Пушкин");
  });
});

describe("anagram picture", () => {
  const ruText = dayText("ru-anagram-daily", 1);
  const enText = dayText("anagram-daily", 1);
  const ru = anagramDaySchema.parse(JSON.parse(ruText));
  const en = anagramDaySchema.parse(JSON.parse(enText));

  it("sizes the tiles to the words and counts the help", () => {
    const state = {
      ...newAnagramState(ru),
      a: { ...newAnagramState(ru).a, checkedOk: true, revealed: [0, 1] },
      b: { ...newAnagramState(ru).b, checkedOk: true, fullReveal: true },
      checks: 1,
      score: 12.5,
      won: true,
    };
    const card = anagramCard({
      day: ru,
      dayIndex: 1,
      elapsedMs: 0,
      game: hubGame("anagramma"),
      lang: "ru",
      leading: false,
      state,
    });
    expect(card.frame.headline).toBe("12,5 / 20");
    expect(card.frame.note).toBe("слова: 1 · буквы: 2 · проверки: 1");
    if (card.hero.kind === "anagram") {
      expect(card.hero.rows.map((row) => row.cells.length)).toEqual([
        ru.a.word.length,
        ru.b.word.length,
        ru.c.word.length,
      ]);
      expect(card.hero.rows[0]?.cells.slice(0, 3)).toEqual(["opened", "opened", "solved"]);
    }
    expect(leaked(card, ruText)).toEqual([]);
  });

  it("speaks English in the English game", () => {
    const state = { ...newAnagramState(en), score: 20, won: true };
    expect(anagramHelp(state, "en")).toBe("no help");
    const card = anagramCard({
      day: en,
      dayIndex: 1,
      elapsedMs: 65_000,
      game: hubGame("anagram-daily"),
      lang: "en",
      leading: true,
      state,
    });
    expect(card.frame.caption).toBe("Solved");
    expect(card.frame.leaderLabel).toBe("Leader of the day");
    expect(card.frame.note).toBe("time 1:05 · no help");
    expect(leaked(card, enText)).toEqual([]);
  });
});

describe("board pictures", () => {
  it("shows Train Tracks clues and entrances, never rails", () => {
    const day = trackDaySchema.parse(JSON.parse(dayText("train-tracks", 1)));
    const card = tracksCard({ day, dayIndex: 1, elapsedMs: 83_000, leading: false });
    expect(card.frame.headline).toBe("1:23");
    expect(card.frame.note).toBe(`поле ${String(day.rows)}×${String(day.cols)}`);
    expect(Object.keys(card.hero)).not.toContain("solution");
    expect(Object.keys(card.hero)).not.toContain("givens");
    expect(JSON.stringify(card)).not.toContain(JSON.stringify(day.solution));
  });

  it("shows the Battleships fleet as lengths, never positions", () => {
    const day = fleetDaySchema.parse(JSON.parse(dayText("battleships", 1)));
    const card = fleetCard({ day, dayIndex: 1, elapsedMs: 0, leading: false });
    expect(card.frame.headline).toBe("Решено");
    if (card.hero.kind === "fleet") {
      expect(card.hero.fleet.toSorted((a, b) => a - b)).toEqual(
        day.fleet.toSorted((a, b) => a - b),
      );
    }
    expect(Object.keys(card.hero)).not.toContain("solution");
    expect(JSON.stringify(card)).not.toContain(JSON.stringify(day.solution));
  });
});

/**
 * Paints a test picture.
 *
 * @param width - Width.
 * @param height - Height.
 * @param paint - RGBA of each pixel.
 * @returns The pixels.
 */
function pixels(
  width: number,
  height: number,
  paint: (x: number, y: number) => [number, number, number, number],
): Pixels {
  const data: Array<number> = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      data.push(...paint(x, y));
    }
  }
  return { data, height, width };
}

describe("outline of an article picture", () => {
  it("draws a line where dark meets light", () => {
    const art = lineArt(pixels(20, 20, (x) => (x < 10 ? [0, 0, 0, 255] : [255, 255, 255, 255])));
    expect(art.width).toBe(20);
    expect(art.bits).toHaveLength(400);
    const row = art.bits.slice(10 * 20, 11 * 20);
    expect(row[9]).toBe(1);
    expect(row[10]).toBe(1);
    expect(row[3]).toBe(0);
    expect(row[16]).toBe(0);
  });

  it("gives no lines for a flat or transparent picture", () => {
    expect(lineArt(pixels(12, 12, () => [120, 30, 200, 255])).bits).not.toContain(1);
    expect(lineArt(pixels(12, 12, (x) => [0, 0, 0, x < 6 ? 0 : 0])).bits).not.toContain(1);
  });

  it("keeps only bits, no colours or tones", () => {
    const art = lineArt(pixels(16, 16, (x, y) => [x * 16, y * 16, 90, 255]));
    expect(new Set(art.bits).size).toBeLessThanOrEqual(2);
    expect(art.bits.every((bit) => bit === 0 || bit === 1)).toBe(true);
  });
});

/**
 * A timer that always reads the given time.
 *
 * @param ms - Time to read.
 * @returns The timer and whether it runs.
 */
function fakeTimer(ms: number): PlayTimer & { started: boolean } {
  const timer = {
    destroy: () => {
      timer.started = false;
    },
    elapsed: () => ms,
    running: () => timer.started,
    start: () => {
      timer.started = true;
    },
    started: false,
    stop: () => {
      timer.started = false;
      return ms;
    },
  };
  return timer;
}

describe("Которыб play time", () => {
  const finished: DayRecord = {
    ...emptyRecord(true),
    elapsedMs: 5000,
    results: Array.from({ length: 10 }, () => "win" as const),
  };

  it("starts at the first answer and stops at the last", () => {
    const first = fakeTimer(1200);
    expect(kotorybElapsed(null, first, false)).toBe(1200);
    expect(first.started).toBe(true);
    const last = fakeTimer(90_000);
    last.start();
    expect(kotorybElapsed(emptyRecord(true), last, true)).toBe(90_000);
    expect(last.started).toBe(false);
  });

  it("keeps the time of a day finished before, and none for days before the timer", () => {
    const timer = fakeTimer(1);
    expect(kotorybElapsed(finished, timer, true)).toBe(5000);
    expect(timer.started).toBe(false);
    expect(kotorybElapsed({ ...finished, elapsedMs: undefined }, timer, true)).toBeUndefined();
    expect(kotorybElapsed(null, null, true)).toBeUndefined();
  });

  it("travels to the original record and to the table, ranked by score as before", () => {
    const legacy = kotorybToLegacy(finished, null, 1);
    expect(legacy.elapsedMs).toBe(5000);
    expect(kotorybFromLegacy(legacy)?.elapsedMs).toBe(5000);
    expect(kotorybFromLegacy({ ...legacy, elapsedMs: undefined })).not.toHaveProperty("elapsedMs");
    const result = kotorybDayResult(finished);
    expect(result.ms).toBe(5000);
    expect(result.score).toBe(10);
    expect(kotorybDayResult({ ...finished, elapsedMs: 9e12 }).ms).toBe(7 * 24 * 60 * 60 * 1000);
    expect(kotorybDayResult({ ...finished, elapsedMs: undefined }).ms).toBe(0);
  });
});
