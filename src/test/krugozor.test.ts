import { describe, expect, it } from "vitest";

import {
  dayOrbs,
  dayWon,
  forcedCards,
  lastPair,
  matches,
  maskHint,
  newKrugozorState,
  openFirst,
  ownAnswer,
  leftInGroups,
  orbParts,
  orbsOf,
  sortCard,
  sortForced,
  submitAnswer,
  thresholds,
  triedPartners,
  tryPair,
} from "@/lib/games/krugozor";
import type { KrugozorDay } from "@/lib/games/krugozor";

const base = { id: "q", prompt: "", section: "", title: "" };
const DAY: KrugozorDay = {
  puzzles: [
    {
      ...base,
      engine: "pairs",
      left: ["a", "b", "c"],
      lorder: [0, 1, 2],
      right: ["x", "y", "z"],
      rorder: [0, 1, 2],
    },
    {
      ...base,
      cards: Array.from({ length: 12 }, (_, index) => ({ g: index % 2, t: String(index) })),
      engine: "groups",
      labels: ["да", "нет"],
    },
    { ...base, engine: "input", items: [{ a: "Менделеев", q: "?" }] },
  ],
};
const [pairs, groups, input] = DAY.puzzles;
const fresh = newKrugozorState(DAY).quizzes[0];

describe("Кругозор", () => {
  it("gives orbs for 2, 5 and 10 right answers, and by thirds in short quizzes", () => {
    expect(thresholds(12)).toEqual([2, 5, 10]);
    expect(thresholds(3)).toEqual([1, 2, 3]);
  });

  it("takes one heart for a wrong pair and nothing for trying it again", () => {
    if (pairs === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    const once = tryPair(pairs, fresh, 0, 1);

    expect(once.hearts).toBe(2);
    expect(tryPair(pairs, once, 0, 1).hearts).toBe(2);
    expect(orbsOf(pairs, tryPair(pairs, once, 0, 0))).toBe(1);
  });

  it("remembers which partners were already missed with an item, on both sides", () => {
    if (pairs === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    const state = tryPair(pairs, tryPair(pairs, fresh, 0, 1), 2, 1);

    expect(triedPartners(state, "left", 0)).toEqual([1]);
    expect(triedPartners(state, "right", 1)).toEqual([0, 2]);
    expect(triedPartners(state, "left", 1)).toEqual([]);
  });

  it("shows how many cards of each category are left: 6 and 6 at the start", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    expect(leftInGroups(groups, fresh)).toEqual([6, 6]);

    const state = sortCard(groups, sortCard(groups, fresh, 0, false), 1, true);

    expect(leftInGroups(groups, state)).toEqual([5, 5]);
  });

  it("fills an orb in parts: half after 1 of 2, a third after 3 of 5", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    let state = sortCard(groups, fresh, 0, true);

    expect(orbParts(groups, state)).toEqual([
      { filled: 1, of: 2 },
      { filled: 0, of: 1 },
      { filled: 0, of: 1 },
    ]);

    state = sortCard(groups, sortCard(groups, state, 1, true), 2, true);

    expect(orbParts(groups, state)).toEqual([
      { filled: 1, of: 1 },
      { filled: 1, of: 3 },
      { filled: 0, of: 1 },
    ]);
  });

  it("freezes the score when the hearts run out; later answers do not count", () => {
    if (groups === undefined || fresh === undefined) {
      throw new Error("fixture");
    }
    let state = sortCard(groups, fresh, 0, true);
    state = sortCard(groups, state, 1, true);
    for (const card of [2, 3, 4]) {
      state = sortCard(groups, state, card, false);
    }

    expect(state.done).toBe(true);
    expect(state.scored).toBe(2);
    expect(
      orbsOf(
        groups,
        sortCard(groups, sortCard(groups, sortCard(groups, state, 5, true), 6, true), 7, true),
      ),
    ).toBe(1);
  });

  it("forgives small typos and ё, and a repeated wrong answer costs nothing", () => {
    if (input === undefined || fresh === undefined || input.engine !== "input") {
      throw new Error("fixture");
    }
    const [item] = input.items;
    if (item === undefined) {
      throw new Error("fixture");
    }

    expect(matches("менделев", "Менделеев")).toBe(true);
    expect(matches("ежик", "Ёжик")).toBe(true);
    expect(matches("кот", "Кит")).toBe(false);
    const wrong = submitAnswer(input, fresh, 0, item, "Ломоносов");

    expect(wrong.state.hearts).toBe(2);
    expect(submitAnswer(input, wrong.state, 0, item, "ломоносов").verdict).toBe("repeat");
    expect(maskHint("Кот", 1)).toBe("_ _ _");
    expect(maskHint("Кот", 2)).toBe("К _ _");
    // words stay apart (player feedback 2026-12-31: the mask hid the space in «Тауэрский мост»)
    expect(maskHint("Тауэрский мост", 1)).toBe("_ _ _ _ _ _ _ _ _   _ _ _ _");
    expect(maskHint("Мачу-Пикчу", 2)).toBe("М _ _ _ - _ _ _ _ _");
  });

  it("keeps the player's own accepted answer when it reads differently from the shown one", () => {
    if (input === undefined || fresh === undefined || input.engine !== "input") {
      throw new Error("fixture");
    }
    const [item] = input.items;
    if (item === undefined) {
      throw new Error("fixture");
    }
    const exact = submitAnswer(input, fresh, 0, item, ` ${item.a.toUpperCase()} `);

    expect(exact.verdict).toBe("right");
    expect(ownAnswer(exact.state, 0, item)).toBeNull();

    const other = { ...item, a: `${item.a} (основной)`, alt: [item.a] };
    const right = submitAnswer(input, fresh, 0, other, item.a);

    expect(right.verdict).toBe("right");
    expect(ownAnswer(right.state, 0, other)).toBe(item.a);
    // states saved before the field existed show nothing
    expect(ownAnswer({ ...right.state, typed: undefined }, 0, other)).toBeNull();
  });

  it("Roman numerals, ordinals and digits are one answer, as in the original", () => {
    expect(matches("Пётр 1", "Пётр I")).toBe(true);
    expect(matches("Петр первый", "Пётр I")).toBe(true);
    expect(matches("Людовик XIV", "Людовик 14")).toBe(true);
    expect(matches("Карл Великий", "Карл I Великий")).toBe(true);
  });

  it("a typo never changes the number", () => {
    expect(matches("Пётр II", "Пётр I")).toBe(false);
    expect(matches("Екатерина 2", "Екатерина I")).toBe(false);
  });
});

describe("openFirst", () => {
  it("keeps the original order while nothing is answered", () => {
    if (fresh === undefined) {
      throw new Error("fixture");
    }
    expect(openFirst(3, { ...fresh, ok: {} })).toEqual([0, 1, 2]);
  });

  it("moves answered items, right or wrong, to the end in their own order", () => {
    if (fresh === undefined) {
      throw new Error("fixture");
    }
    const state = { ...fresh, ok: { "0": true, "2": false } };
    expect(openFirst(4, state)).toEqual([1, 3, 0, 2]);
  });
});

describe("cards and pairs that need no choice", () => {
  it("sorts the rest of the cards once one group is used up, as right answers at no cost", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    expect(forcedCards(groups, fresh)).toEqual([]);
    let state = sortCard(groups, fresh, 1, false);
    for (const index of [3, 5, 7, 9, 11]) {
      state = sortCard(groups, state, index, true);
    }
    expect(leftInGroups(groups, state)).toEqual([6, 0]);
    expect(forcedCards(groups, state)).toEqual([0, 2, 4, 6, 8, 10]);
    const filled = sortForced(groups, state);
    expect(filled.hearts).toBe(2);
    expect(filled.done).toBe(true);
    expect(Object.values(filled.ok).filter(Boolean)).toHaveLength(11);
  });

  it("forces nothing while both groups still have cards", () => {
    if (groups?.engine !== "groups" || fresh === undefined) {
      throw new Error("fixture");
    }
    const state = sortCard(groups, fresh, 0, true);
    expect(forcedCards(groups, state)).toEqual([]);
    expect(sortForced(groups, state)).toBe(state);
  });

  it("finds the last open pair only after the others are found", () => {
    if (pairs?.engine !== "pairs" || fresh === undefined) {
      throw new Error("fixture");
    }
    expect(lastPair(pairs, fresh)).toBeNull();
    const one = tryPair(pairs, fresh, 0, 0);
    expect(lastPair(pairs, one)).toBeNull();
    const two = tryPair(pairs, one, 2, 2);
    expect(lastPair(pairs, two)).toBe(1);
    const all = tryPair(pairs, two, 1, 1);
    expect(all.done).toBe(true);
    expect(lastPair(pairs, all)).toBeNull();
  });
});

describe("dayWon", () => {
  it("takes the day from six orbs on, even with a quiz not over", () => {
    const day: KrugozorDay = {
      puzzles: [DAY.puzzles[1], DAY.puzzles[1], DAY.puzzles[1]].flatMap((quiz) =>
        quiz === undefined ? [] : [quiz],
      ),
    };
    const start = newKrugozorState(day);
    const ten = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [String(index), true]));
    const five = Object.fromEntries(Array.from({ length: 5 }, (_, index) => [String(index), true]));
    const state = {
      quizzes: start.quizzes.map((quiz, index) => ({ ...quiz, ok: index === 0 ? ten : five })),
    };
    expect(dayOrbs(day, state)).toBe(3 + 2 + 2);
    expect(state.quizzes.every((quiz) => quiz.done)).toBe(false);
    expect(dayWon(day, state)).toBe(true);
    expect(dayWon(day, start)).toBe(false);
  });
});
