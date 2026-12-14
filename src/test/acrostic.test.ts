import ruHyphen from "hyphen/ru";
import { describe, expect, it } from "vitest";

import {
  answerWords,
  breakPoints,
  capacityOf,
  clueOfCell,
  giveUp,
  guess,
  isComplete,
  keyWords,
  longestWord,
  newAcrosticState,
  normalize,
  parseFact,
  closedLetters,
  revealClue,
  revealLetter,
  shareSquares,
  splitWord,
} from "@/lib/games/acrostic";
import type { AcrosticDay, FactToken } from "@/lib/games/acrostic";

// Fact "Ёж на ели": cells Е1 Ж2 Н3 А4 Е5 Л6 И7.
const DAY: AcrosticDay = {
  clues: [
    { answer: "ЕИЛ", cells: [1, 7, 6], clue: "Первая" },
    { alt_answers: ["Жена"], answer: "ЖНЕА", cells: [2, 3, 5, 4], clue: "Вторая" },
  ],
  fact: "Ёж на ели",
  key: "еж",
};

function run(word: string): string {
  return ruHyphen.hyphenateSync(word, { hyphenChar: "|" });
}

function spelled(pieces: ReadonlyArray<ReadonlyArray<FactToken>>): Array<string> {
  return pieces.map((piece) =>
    piece.map((token) => (token.kind === "cell" ? token.letter : token.glyph)).join(""),
  );
}

describe("Акросстих", () => {
  it("ignores case, ё and punctuation", () => {
    expect(normalize("Ёж-на, ели!")).toBe("ЕЖНАЕЛИ");
  });

  it("numbers the letters of the fact from 1 and keeps punctuation in place", () => {
    const words = parseFact("Да, это");
    expect(words).toHaveLength(2);
    expect(words[0]).toEqual([
      { cell: 1, kind: "cell", letter: "Д" },
      { cell: 2, kind: "cell", letter: "А" },
      { glyph: ",", kind: "glyph" },
    ]);
  });

  it("a clue answer opens its cells in the fact", () => {
    const result = guess(DAY, newAcrosticState(), "еил", true);
    expect(result.verdict).toBe("answer");
    expect(result.state.known).toEqual([1, 6, 7]);
  });

  it("an alternative spelling opens the same cells", () => {
    expect(guess(DAY, newAcrosticState(), "жена", true).state.known).toEqual([2, 3, 4, 5]);
  });

  it("the key phrase opens the first letter of every answer", () => {
    const result = guess(DAY, newAcrosticState(), "ёж", true);
    // «ЕЖ» is both the first word of the fact (cells 1, 2) and the key (cells 1, 2).
    expect(result.state.known).toEqual([1, 2]);
  });

  it("a wrong guess costs a miss only on Enter", () => {
    expect(guess(DAY, newAcrosticState(), "кот", false).state.misses).toBe(0);
    expect(guess(DAY, newAcrosticState(), "кот", true).state.misses).toBe(1);
  });

  it("an opened target is reported, not counted again", () => {
    const once = guess(DAY, newAcrosticState(), "еил", true).state;
    const twice = guess(DAY, once, "еил", true);
    expect(twice.verdict).toBe("already");
    expect(twice.state.guesses).toBe(1);
  });

  it("the day ends when every cell is open", () => {
    const one = guess(DAY, newAcrosticState(), "еил", true).state;
    expect(isComplete(DAY, one)).toBe(false);
    expect(isComplete(DAY, guess(DAY, one, "жена", true).state)).toBe(true);
  });

  it("each part of a hyphenated word opens alone, and the whole word too", () => {
    // Fact "Рио-де ок": cells Р1 И2 О3 Д4 Е5 О6 К7.
    const day: AcrosticDay = {
      clues: [{ answer: "РОК", cells: [1, 6, 7], clue: "" }],
      fact: "Рио-де ок",
      key: "р",
    };
    expect(guess(day, newAcrosticState(), "рио", true).state.known).toEqual([1, 2, 3]);
    expect(guess(day, newAcrosticState(), "де", true).state.known).toEqual([4, 5]);
    expect(guess(day, newAcrosticState(), "риоде", true).state.known).toEqual([1, 2, 3, 4, 5]);
  });

  it("a short word inside a longer one counts at once and stays in the box while typing goes on", () => {
    // Fact "Рио-де ок": targets РИО, ДЕ, РИОДЕ, ОК, РОК, key Р.
    const day: AcrosticDay = {
      clues: [{ answer: "РОК", cells: [1, 6, 7], clue: "" }],
      fact: "Рио-де ок",
      key: "р",
    };
    const short = guess(day, newAcrosticState(), "рио", false);
    expect(short.verdict).toBe("word");
    expect(short.state.known).toEqual([1, 2, 3]);
    expect(short).toMatchObject({ held: "РИО", text: "рио" });
    const typing = guess(day, short.state, "риод", false, short.held);
    expect(typing).toMatchObject({ held: "РИО", text: "риод", verdict: "wait" });
    const whole = guess(day, typing.state, "риоде", false, typing.held);
    expect(whole).toMatchObject({ held: "", text: "", verdict: "word" });
    expect(whole.state.known).toEqual([1, 2, 3, 4, 5]);
    const other = guess(day, short.state, "риоо", false, short.held);
    expect(other).toMatchObject({ held: "", text: "О", verdict: "wait" });
  });

  it("on Enter a clue answer with a typo still opens", () => {
    // Fact "Сосна": cells С1 О2 С3 Н4 А5; the five-letter answer allows one typo, four letters none.
    const day: AcrosticDay = {
      clues: [{ answer: "СОСНА", cells: [1, 2, 3, 4, 5], clue: "" }],
      fact: "Сосна",
      key: "с",
    };
    expect(guess(day, newAcrosticState(), "сасна", true).state.known).toEqual([1, 2, 3, 4, 5]);
    expect(guess(day, newAcrosticState(), "сасна", false).verdict).toBe("wait");
    expect(guess(DAY, newAcrosticState(), "жнеп", true).verdict).toBe("miss");
  });

  it("share squares tell a typed answer from one opened by fact words", () => {
    const typed = guess(DAY, newAcrosticState(), "еил", true).state;
    const words = ["на", "ели", "еж"].reduce(
      (state, text) => guess(DAY, state, text, true).state,
      typed,
    );
    expect(words.how).toEqual(["answer", "text"]);
    expect(shareSquares(DAY, words)).toBe("🟩🟦");
  });

  it("giving up keeps the letters open before it and marks unsolved clues", () => {
    const typed = guess(DAY, newAcrosticState(), "еил", true).state;
    const given = giveUp(DAY, typed);
    expect(given.knownBeforeGiveUp).toBe(3);
    expect(shareSquares(DAY, given)).toBe("🟩⬛");
  });
  it("splits a clue answer into words by its display form, hyphen kept as a mark", () => {
    const words = answerWords({
      answer: "АДАЛАВЛЕЙС",
      cells: [70, 10, 46, 22, 33, 78, 8, 9, 74, 86],
      clue: "Английский математик",
      display: "Ада Лавлейс",
    });
    expect(words.map((word) => word.length)).toEqual([3, 7]);
    expect(words[1]?.[0]).toEqual({ cell: 22, kind: "cell", letter: "Л" });
    const hyphenated = answerWords({ answer: "АБВ", cells: [1, 2, 3], clue: "x", display: "а-бв" });
    expect(hyphenated).toHaveLength(1);
    expect(hyphenated[0]?.[1]).toEqual({ glyph: "-", kind: "glyph" });
    expect(longestWord(words)).toBe(7);
  });

  it("keeps the answer whole when the display form holds other letters", () => {
    const words = answerWords({ answer: "АБВ", cells: [1, 2, 3], clue: "x", display: "где" });
    expect(words).toHaveLength(1);
    expect(words[0]).toHaveLength(3);
  });
  it("hyphenates only a word too long for a line, by Russian syllables", () => {
    const [long = []] = parseFact("Достопримечательностью");
    expect(capacityOf(320)).toBe(15);
    expect(spelled(splitWord(long, 15, breakPoints(long, run)))).toEqual([
      "ДОСТОПРИМЕЧА-",
      "ТЕЛЬНОСТЬЮ",
    ]);
    const [short = []] = parseFact("исследователей");
    expect(splitWord(short, 15, breakPoints(short, run))).toHaveLength(1);
    const [joined = []] = parseFact("аристократ-антифашист");
    expect(spelled(splitWord(joined, 15, breakPoints(joined, run)))).toEqual([
      "АРИСТОКРАТ-",
      "АНТИФАШИСТ",
    ]);
  });
});

describe("Акросстих: части ответа и слова из одной буквы", () => {
  // Fact "Юго к Эки": cells Ю1 Г2 О3 К4 Э5 К6 И7.
  const day: AcrosticDay = {
    clues: [
      { answer: "ЮГОЭКИ", cells: [1, 2, 3, 5, 6, 7], clue: "Футболист", display: "Юго Эки" },
      { answer: "К", cells: [4], clue: "Предлог" },
    ],
    fact: "Юго к Эки",
    key: "юк",
  };

  it("each word of a two-word answer opens its own cells alone", () => {
    const second = guess(day, newAcrosticState(), "эки", false);
    expect(second.verdict).toBe("part");
    expect(second.state.known).toEqual([5, 6, 7]);
    const first = guess(day, second.state, "юго", true);
    expect(first.state.known).toEqual([1, 2, 3, 5, 6, 7]);
    expect(first.state.how[0]).toBe("answer");
  });

  it("a one-letter word opens while typing, and once open does not wipe the next word's first letter", () => {
    const hit = guess(day, newAcrosticState(), "к", false);
    expect(hit.state.known).toEqual([4]);
    const again = guess(day, hit.state, "к", false);
    expect(again.verdict).toBe("wait");
    expect(again.text).toBe("к");
  });

  it("while typing, open words are ignored: «в» open, then «во» keeps its «в»", () => {
    // Fact "в о ва": one-letter words В1 and О2, then ВА; no target starts with «во».
    const vo: AcrosticDay = {
      clues: [{ answer: "ОВВА", cells: [2, 1, 3, 4], clue: "" }],
      fact: "в о ва",
      key: "о",
    };
    const v = guess(vo, newAcrosticState(), "в", true).state;
    const typing = guess(vo, v, "в", false);
    expect(typing).toMatchObject({ held: "", text: "в", verdict: "wait" });
    const next = guess(vo, typing.state, "во", false, typing.held);
    expect(next.text).toBe("во");
    expect(next.state.known).toEqual([1]);
    expect(guess(vo, v, "в", true).verdict).toBe("already");
  });

  it("records the order in which clues become fully open", () => {
    const small = guess(day, newAcrosticState(), "к", true);
    expect(small.state.order).toEqual([1]);
    const part = guess(day, small.state, "эки", true);
    expect(part.state.order).toEqual([1]);
    const full = guess(day, part.state, "юго", true);
    expect(full.state.order).toEqual([1, 0]);
  });

  it("a part of a two-word answer opens while typing", () => {
    expect(guess(day, newAcrosticState(), "юго", false).state.known).toEqual([1, 2, 3]);
  });
});

describe("clueOfCell", () => {
  it("finds the clue whose answer holds a cell of the fact", () => {
    expect(clueOfCell(DAY, 1)).toBe(0);
    expect(clueOfCell(DAY, 6)).toBe(0);
    expect(clueOfCell(DAY, 4)).toBe(1);
  });

  it("returns null for a cell no answer holds", () => {
    expect(clueOfCell(DAY, 99)).toBeNull();
  });
});

describe("keyWords", () => {
  it("splits the key into upper-case letters by word", () => {
    expect(keyWords("албанская  буква")).toEqual([
      ["А", "Л", "Б", "А", "Н", "С", "К", "А", "Я"],
      ["Б", "У", "К", "В", "А"],
    ]);
    expect(keyWords(" еж ")).toEqual([["Е", "Ж"]]);
  });
});

describe("hints", () => {
  it("opens the tapped letter, one hint per letter, and marks the clue yellow", () => {
    const one = revealLetter(DAY, newAcrosticState(), 7);
    expect(one.known).toEqual([7]);
    expect(one.hinted).toEqual([7]);
    expect(revealLetter(DAY, one, 7)).toBe(one);
    const solved = guess(DAY, guess(DAY, one, "еил", false).state, "жнеа", false).state;
    expect(isComplete(DAY, solved)).toBe(true);
    expect(solved.hinted).toEqual([7]);
    expect(shareSquares(DAY, solved)).toBe("🟨🟩");
  });

  it("opens the rest of a word, each closed letter a hint, and can finish the day", () => {
    const part = revealLetter(DAY, newAcrosticState(), 2);
    expect(closedLetters(DAY, part, 1)).toBe(3);
    const word = revealClue(DAY, part, 1);
    expect(word.hinted).toEqual([2, 3, 5, 4]);
    expect(word.how).toEqual(["", "help"]);
    expect(word.order).toEqual([1]);
    expect(revealClue(DAY, word, 1)).toBe(word);
    const all = revealClue(DAY, word, 0);
    expect(isComplete(DAY, all)).toBe(true);
    expect(all.hinted).toHaveLength(7);
    expect(shareSquares(DAY, all)).toBe("🟨🟨");
  });
});
