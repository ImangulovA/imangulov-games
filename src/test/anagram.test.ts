import { describe, expect, it } from "vitest";

import {
  anagramShareText,
  checkSource,
  giveUp,
  newAnagramState,
  poolLeft,
  reconcilePool,
  revealClue,
  revealFinalLetter,
  revealSourceLetter,
  revealSourceWord,
  submitFinal,
} from "@/lib/games/anagram";
import type { AnagramDay } from "@/lib/games/anagram";

const DAY: AnagramDay = {
  a: { clue: "", word: "СОЛЬ" },
  b: { clue: "", word: "ТЕНИ" },
  c: { clue: "", word: "НОСИТЕЛЬ" },
  difficulty: 1,
};

describe("Anagram scoring", () => {
  it("starts at 20 and takes 0.5 for a check", () => {
    const state = newAnagramState(DAY);

    expect(state.score).toBe(20);
    expect(checkSource(state, DAY, "a").score).toBe(19.5);
  });

  it("takes 1 per source letter and at most 4 per source word", () => {
    let state = newAnagramState(DAY);
    state = revealSourceLetter(state, DAY, "a");

    expect(state.score).toBe(19);
    expect(revealSourceWord(state, DAY, "a").score).toBe(16);
  });

  it("takes 1.5 for a final letter, 4 for the clue and 1 for a wrong answer", () => {
    const state = newAnagramState(DAY);

    expect(revealFinalLetter(state, DAY).score).toBe(18.5);
    expect(revealClue(state).score).toBe(16);
    expect(submitFinal({ ...state, final: Array.from("ЛЬСТЕНИО") }, DAY).score).toBe(19);
  });

  it("ends the day on the right answer without a charge, and at zero on giving up", () => {
    const state = newAnagramState(DAY);
    const won = submitFinal({ ...state, final: Array.from("НОСИТЕЛЬ") }, DAY);

    expect(won.finished && won.won).toBe(true);
    expect(won.score).toBe(20);
    expect(giveUp(state).score).toBe(0);
  });

  it("accepts every exact anagram of the answer listed in accept, and the answer itself", () => {
    const day: AnagramDay = {
      a: { clue: "", word: "ЕЛЕ" },
      accept: ["ВЛАДЕНИЕ", "ДАВЛЕНИЕ", "НЕВИДЕЛА"],
      b: { clue: "", word: "ДИВАН" },
      c: { clue: "", word: "ВЛАДЕНИЕ" },
      difficulty: 2,
    };
    const state = newAnagramState(day);

    for (const word of ["ДАВЛЕНИЕ", "ВЛАДЕНИЕ"]) {
      expect(submitFinal({ ...state, final: Array.from(word) }, day).won).toBe(true);
    }
    expect(submitFinal({ ...state, final: Array.from("ВЛАДЕНИЕ") }, { ...day, accept: ["ДАВЛЕНИЕ"] }).won).toBe(
      true,
    );
    expect(submitFinal({ ...state, final: Array.from("ДЕВАЛНИЕ") }, day).won).toBe(false);
  });

  it("keeps the pool equal to the letters typed in the two words", () => {
    expect(reconcilePool(["Ь", "С"], ["С", "О", "", "Ь"])).toEqual(["Ь", "С", "О"]);
  });

  it("takes a letter out of the pool once it stands in the final answer, one tile per letter", () => {
    const pool = ["С", "О", "Л", "О"];

    expect(poolLeft(pool, ["", "", "", ""]).map((each) => each.letter)).toEqual([
      "С",
      "О",
      "Л",
      "О",
    ]);
    expect(poolLeft(pool, ["о", "", "", ""]).map((each) => each.index)).toEqual([0, 2, 3]);
    expect(poolLeft(pool, ["О", "О", "Ж", ""]).map((each) => each.letter)).toEqual(["С", "Л"]);
  });

  it("shares as the original: link alone, then score, result emoji and marks", () => {
    expect(anagramShareText("https://x/a/", 5, 17.5, "🔍")).toBe(
      "https://x/a/\n#5 -- 17.5/20 🐗🤯 🔍",
    );
    expect(anagramShareText("https://x/a/", 5, 0.4, "❌")).toBe("https://x/a/\n#5 -- 0.4/20 ❌");
  });
});
