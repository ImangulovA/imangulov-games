import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  krugozorDaySchema,
  krugozorStateSchema,
  newKrugozorState,
  orbsOf,
  sortCard,
  submitAnswer,
  tryPair,
} from "@/lib/games/krugozor";
import type { KrugozorState, QuizState } from "@/lib/games/krugozor";
import { krugozorLegacy, krugozorLegacyResult } from "@/lib/legacy/krugozor";
import type { LegacyRecord } from "@/lib/legacy/storage";

const DAY = krugozorDaySchema.parse({
  puzzles: [
    {
      engine: "pairs",
      id: "p",
      left: ["a", "b", "c"],
      lorder: [0, 1, 2],
      prompt: "p",
      right: ["a", "b", "c"],
      rorder: [0, 1, 2],
      section: "s",
      title: "Pairs",
    },
    {
      cards: [
        { g: 0, t: "x" },
        { g: 1, t: "y" },
      ],
      engine: "groups",
      id: "g",
      labels: ["A", "B"],
      prompt: "p",
      section: "s",
      title: "Groups",
    },
    {
      engine: "input",
      id: "i",
      items: [{ a: "Москва", q: "q" }],
      prompt: "p",
      section: "s",
      title: "Input",
    },
    {
      engine: "reveal",
      id: "r",
      items: [{ a: "Париж", q: "q" }],
      mode: "full",
      prompt: "p",
      section: "s",
      title: "Reveal",
    },
  ],
});

const oldPs = z.array(
  z.object({
    done: z.boolean(),
    free: z.boolean().optional(),
    freeEnd: z.boolean().optional(),
    guesses: z.record(z.string(), z.array(z.object({ g: z.string(), lost: z.number().optional() }))),
    hearts: z.number(),
    marks: z.record(z.string(), z.object({ lost: z.number().optional() })),
    ok: z.record(z.string(), z.boolean()),
    scored: z.number().nullable().optional(),
    tries: z.record(z.string(), z.number()),
  }),
);
const oldState = z.object({ open: z.null(), ps: oldPs });
const oldResult = z.object({
  correct: z.number(),
  hearts: z.number(),
  mistakes: z.number(),
  orbs: z.number(),
  per: z.array(z.number()),
  won: z.boolean(),
});

const fresh2: QuizState = {
  done: false,
  freeEnd: false,
  gaveUp: false,
  guesses: {},
  hearts: 3,
  lost: {},
  ok: {},
  scored: null,
  wrongPairs: [],
};

const fresh = {
  done: false,
  gaveUp: false,
  guesses: {},
  hearts: 3,
  marks: {},
  ok: {},
  tries: {},
};

const unfinished: LegacyRecord = {
  finished: false,
  state: {
    open: 0,
    ps: [
      {
        ...fresh,
        hearts: 2,
        marks: { p0: { c: 1 }, "x1-2": { lost: 1 } },
        ok: { "0": true },
      },
      fresh,
      {
        ...fresh,
        guesses: { "0": [{ g: "Киев", lost: 1 }] },
        hearts: 2,
        tries: { "0": 1 },
      },
      fresh,
    ],
  },
};

const finished: LegacyRecord = {
  finished: true,
  result: { mistakes: 3, orbs: 7, per: [3, 2, 1, 1], ms: 1000, won: true },
  state: {
    open: null,
    ps: [
      { ...fresh, done: true, marks: {}, ok: { "0": true, "1": true, "2": true } },
      { ...fresh, done: true, ok: { "0": true, "1": false }, hearts: 2, marks: { c1: { lost: 1 } } },
      {
        ...fresh,
        done: true,
        free: true,
        freeEnd: true,
        guesses: { "0": [{ g: "a", lost: 1 }, { g: "b", lost: 2 }, { g: "c", lost: 3 }] },
        hearts: 0,
        scored: 0,
        tries: { "0": 3 },
      },
      { ...fresh, done: true, gaveUp: true },
    ],
  },
};

/** Saved before marks, guesses and free play existed. */
const old: LegacyRecord = {
  finished: false,
  state: { open: null, ps: [0, 1, 2, 3].map(() => ({ done: false, gaveUp: false, hearts: 3, ok: {}, tries: {} })) },
};

describe("krugozor legacy adapter", () => {
  it("reads an unfinished day", () => {
    const entry = krugozorLegacy.toEntry(unfinished);
    expect(entry?.finished).toBe(false);
    expect(entry?.summary).toBe("");
    const state = krugozorStateSchema.parse(entry?.state);
    expect(state.quizzes[0]?.wrongPairs).toEqual(["1-2"]);
    expect(state.quizzes[0]?.lost).toEqual({ "p1-2": 1 });
    expect(state.quizzes[2]?.guesses).toEqual({ "0": ["Киев"] });
    expect(state.quizzes[2]?.lost).toEqual({ "g0:Киев": 1 });
  });

  it("reads a finished day with its summary and frozen score", () => {
    const entry = krugozorLegacy.toEntry(finished);
    expect(entry?.finished).toBe(true);
    expect(entry?.summary).toBe("7/12");
    const state = krugozorStateSchema.parse(entry?.state);
    expect(state.quizzes[2]?.scored).toBe(0);
    expect(state.quizzes[2]?.freeEnd).toBe(true);
    expect(state.quizzes.every((quiz) => quiz.done)).toBe(true);
  });

  it("reads an old save lacking newer fields", () => {
    const entry = krugozorLegacy.toEntry(old);
    const state = krugozorStateSchema.parse(entry?.state);
    expect(state).toEqual(newKrugozorState(DAY));
  });

  it("returns null for an unreadable record", () => {
    expect(krugozorLegacy.toEntry({ state: { ps: [] } })).toBeNull();
    expect(krugozorLegacy.toEntry({ finished: true, state: finished.state })).toBeNull();
  });

  it("keeps what the original reads on the way back", () => {
    const entry = krugozorLegacy.toEntry(unfinished);
    const blobs = krugozorLegacy.toLegacy(entry?.state ?? null, false, null);
    const back = oldState.parse(blobs?.state);
    expect(blobs?.result).toBeNull();
    expect(back.ps[0]?.hearts).toBe(2);
    expect(back.ps[0]?.ok).toEqual({ "0": true });
    expect(back.ps[0]?.marks["x1-2"]).toEqual({ lost: 1 });
    expect(back.ps[2]?.guesses["0"]).toEqual([{ g: "Киев", lost: 1 }]);
    expect(back.ps[2]?.tries["0"]).toBe(1);
  });

  it("keeps free play and the frozen score on the way back", () => {
    const entry = krugozorLegacy.toEntry(finished);
    const result = krugozorLegacyResult(krugozorStateSchema.parse(entry?.state), DAY);
    const blobs = krugozorLegacy.toLegacy(entry?.state ?? null, true, result);
    const back = oldState.parse(blobs?.state);
    expect(blobs?.result).toEqual(result);
    expect(back.ps[2]).toMatchObject({ done: true, free: true, freeEnd: true, hearts: 0, scored: 0 });
    expect(back.ps[1]?.marks["c1"]).toEqual({ lost: 1 });
    expect(back.ps[0]?.done).toBe(true);
    const again = krugozorLegacy.toEntry({ finished: true, result, state: blobs?.state });
    expect(again?.state).toEqual(entry?.state);
  });

  it("returns null for a state of another shape", () => {
    expect(krugozorLegacy.toLegacy({ nope: 1 }, false, null)).toBeNull();
  });

  it("builds the result the original onfinish makes", () => {
    const [pairs, groups, input] = DAY.puzzles;
    let state: KrugozorState = newKrugozorState(DAY);
    const at = (index: number): QuizState => state.quizzes[index] ?? fresh2;
    const set = (index: number, next: QuizState): void => {
      state = { quizzes: state.quizzes.with(index, next) };
    };
    if (pairs === undefined || groups === undefined || input?.engine !== "input") {
      throw new Error("fixture");
    }
    for (const left of [0, 1, 2]) {
      set(0, tryPair(pairs, at(0), left, left));
    }
    set(1, sortCard(groups, at(1), 0, true));
    set(1, sortCard(groups, at(1), 1, false));
    const item = input.items[0];
    if (item !== undefined) {
      set(2, submitAnswer(input, at(2), 0, item, "Москва").state);
    }
    set(3, { ...at(3), done: true, gaveUp: true });
    const result = oldResult.parse(krugozorLegacyResult(state, DAY));
    const per = DAY.puzzles.map((quiz, index) => orbsOf(quiz, at(index)));
    expect(result.per).toEqual(per);
    expect(result.orbs).toBe(per.reduce((sum, each) => sum + each, 0));
    expect(result.mistakes).toBe(1);
    expect(result.hearts).toBe(11);
    expect(result.correct).toBe(5);
    expect(result.won).toBe(result.orbs >= 6);
  });
});

