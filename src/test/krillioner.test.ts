import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  KRILLIONER_TABLES,
  tableResultOf,
  COMMON_START,
  LADDER,
  bankOf,
  canonicalLabel,
  commonestAnswers,
  commonLoss,
  commonStep,
  formatRub,
  flightMs,
  formatShare,
  ladderRunMs,
  poseAfter,
  promptWords,
  rideMs,
  RIDE_PROMPTS,
  routeOf,
  ZONES,
  krillionerDaySchema,
  levenshtein,
  matchAnswer,
  modeEvents,
  newModeState,
  normalise,
  rareMoney,
  rareStep,
  promptDay,
  paidTiers,
  resumeClock,
  scoreAccepted,
  shareText,
  shortShare,
  stem,
  stepBar,
  timeLeft,
  signedRub,
  timedOut,
  titleOf,
  tolerance,
} from "@/lib/games/krillioner";
import type { JudgeVerdict, Prompt } from "@/lib/games/krillioner";
import { krillionerCard } from "@/lib/share-image/krillioner";

const prompt: Prompt = {
  answers: [
    { a: ["пушкин ас"], c: "Пушкин", s: 0.3 },
    { a: [], c: "Лермонтов", s: 0.1 },
    { a: [], c: "Гоголь", s: 0.02 },
    { a: [], c: "Карамзин", s: 0.01 },
    { a: [], c: "Каразин", s: 0.005 },
    { a: [], c: "Бальмонт", s: 0.004 },
    { a: [], c: "Бунин", s: 0.003 },
  ],
  golden: { c: "Гоголь", why: "" },
  id: "t1",
  judgeHint: "",
  note: "",
  reject: ["толстой", "косово", "бальзак", "гогель"],
  rejectWhy: { косово: "спорная территория" },
  strip: ["поэт"],
  text: "Назовите писателя",
};

describe("krillioner ladder", () => {
  it("has 16 rungs from 0 to a million", () => {
    expect(LADDER).toHaveLength(16);
    expect(rareMoney(0)).toBe(0);
    expect(rareMoney(1)).toBe(100);
    expect(rareMoney(15)).toBe(1_000_000);
  });

  it("maps shares to rare steps with inclusive lower bounds", () => {
    expect(rareStep(1)).toBe(1);
    expect(rareStep(0.4)).toBe(1);
    expect(rareStep(0.399)).toBe(2);
    expect(rareStep(0.025)).toBe(7);
    expect(rareStep(0.0249)).toBe(8);
    expect(rareStep(0.001)).toBe(14);
    expect(rareStep(0.00099)).toBe(15);
    expect(rareStep(0)).toBe(15);
  });

  it("maps places in the list to common steps, equal shares sharing a place", () => {
    const shares = [0.3, 0.2, 0.2, 0.1];
    expect(commonStep(0.3, shares)).toBe(15);
    expect(commonStep(0.2, shares)).toBe(14);
    expect(commonStep(0.1, shares)).toBe(13);
    const many = Array.from({ length: 20 }, (_, index) => 0.2 - index * 0.01);
    expect(commonStep(0.06, many)).toBe(1);
    expect(commonStep(0.001, many)).toBe(1);
  });

  it("reads losses from the other end of the ladder", () => {
    expect(commonLoss(15)).toBe(0);
    expect(commonLoss(14)).toBe(500_000);
    expect(commonLoss(13)).toBe(750_000);
    expect(commonLoss(1)).toBe(999_900);
    expect(commonLoss(0)).toBe(1_000_000);
  });

  it("sums the common-mode losses of a sample day", () => {
    const rub = [15, 14, 13, 10, 7, 15, 0].map((step) => ({ rub: commonLoss(step) }));
    expect(COMMON_START - bankOf("common", rub)).toBe(4_214_000);
    expect(bankOf("common", rub)).toBe(2_786_000);
  });

  it("never lets the common bank go below zero", () => {
    expect(
      bankOf(
        "common",
        Array.from({ length: 8 }, () => ({ rub: 1_000_000 })),
      ),
    ).toBe(0);
  });
});

describe("krillioner titles", () => {
  it("names rare results", () => {
    expect(titleOf("rare", 0)).toBe("Кресло заглохло");
    expect(titleOf("rare", 99_999)).toBe("Попутчик");
    expect(titleOf("rare", 100_000)).toBe("Скоростная полоса");
    expect(titleOf("rare", 1_000_000)).toBe("Миллионер");
    expect(titleOf("rare", 7_000_000)).toBe("Криллионер");
  });

  it("names common results", () => {
    expect(titleOf("common", 7_000_000)).toBe("Криллионер");
    expect(titleOf("common", 6_000_000)).toBe("Душа компании");
    expect(titleOf("common", 5_999_999)).toBe("Миллионер");
    expect(titleOf("common", 999_999)).toBe("Сам по себе");
    expect(titleOf("common", 0)).toBe("Кресло заглохло");
  });
});

describe("krillioner share text", () => {
  it("draws squares from the top of the ladder", () => {
    expect([15, 14, 13, 10, 9, 6, 5, 1].map((step) => stepBar(step)).join("")).toBe(
      "🟩🟩🟨🟨🟧🟧🟥🟥",
    );
    expect(stepBar(0)).toBe("⬜");
  });

  it("puts both modes in one message", () => {
    const text = shareText(
      "https://imangulov.uk/krillioner",
      [
        { bank: 126_500, mode: "rare", steps: [6, 8, 10, 4, 7, 9, 11] },
        { bank: 5_990_700, mode: "common", steps: [15, 14, 13, 10, 7, 15, 0] },
      ],
      "ru",
      1,
    );
    expect(text).toBe(
      "https://imangulov.uk/krillioner #1 Самый редкий -- 126 500 ₽\n🟧🟧🟨🟥🟧🟧🟨\n\n" +
        "https://imangulov.uk/krillioner #1 Самый частый -- 5 990 700 ₽\n🟩🟩🟨🟨🟧🟩⬜",
    );
  });

  it("puts each mode's table mark after its sum", () => {
    const text = shareText(
      "https://imangulov.uk/krillioner",
      [
        { bank: 126_500, cup: " 🏆", mode: "rare", steps: [6] },
        { bank: 5_990_700, cup: " 👑", mode: "common", steps: [15] },
      ],
      "ru",
      1,
    );
    expect(text).toBe(
      "https://imangulov.uk/krillioner #1 Самый редкий -- 126 500 ₽ 🏆\n🟧\n\n" +
        "https://imangulov.uk/krillioner #1 Самый частый -- 5 990 700 ₽ 👑\n🟩",
    );
  });

  it("formats money and shares", () => {
    expect(formatRub(1_000_000)).toBe("1 000 000 ₽");
    expect(formatRub(100)).toBe("100 ₽");
    expect(formatShare(0.22)).toBe("~22%");
    expect(formatShare(0.012)).toBe("~1,2%");
    expect(formatShare(0.0006)).toBe("меньше 0,1%");
  });
});

describe("krillioner matching", () => {
  it("normalises case, ё, punctuation, dashes and service words", () => {
    expect(normalise("  «Ёжик»  в  ТУМАНЕ. ")).toBe("ежик в тумане");
    expect(normalise("Винни-Пух")).toBe("винни пух");
    expect(normalise("Что? Где? Когда?")).toBe("что где когда");
    expect(normalise("поэт Пушкин", ["поэт"])).toBe("пушкин");
  });

  it("measures typos by answer length", () => {
    expect(levenshtein("пушкин", "пушкен")).toBe(1);
    expect(tolerance("клён")).toBe(0);
    expect(tolerance("пушкин")).toBe(1);
    expect(tolerance("лермонтов")).toBe(2);
  });

  it("accepts exact answers, aliases and stripped words", () => {
    expect(matchAnswer(prompt, "ПУШКИН")).toEqual({ how: "exact", index: 0, kind: "list" });
    expect(matchAnswer(prompt, "Пушкин АС")).toEqual({ how: "exact", index: 0, kind: "list" });
    expect(matchAnswer(prompt, "поэт Лермонтов")).toEqual({ how: "exact", index: 1, kind: "list" });
  });

  it("rejects listed wrong answers and bad lengths without the judge", () => {
    expect(matchAnswer(prompt, "Толстой")).toEqual({ kind: "reject", why: "" });
    expect(matchAnswer(prompt, "Косово")).toEqual({ kind: "reject", why: "спорная территория" });
    expect(matchAnswer(prompt, "я")).toEqual({ kind: "length", tooShort: true });
    expect(matchAnswer(prompt, "а".repeat(61))).toEqual({ kind: "length", tooShort: false });
  });

  it("takes a one-letter list answer such as the language C, other one-letter answers are too short", () => {
    const letters: Prompt = { ...prompt, answers: [{ a: ["си"], c: "C", s: 0.3 }] };
    expect(matchAnswer(letters, "c")).toEqual({ how: "exact", index: 0, kind: "list" });
    expect(matchAnswer(letters, "D")).toEqual({ kind: "length", tooShort: true });
    expect(matchAnswer(letters, "?")).toEqual({ kind: "length", tooShort: true });
  });

  it("corrects one typo in a 6-letter answer to the list answer", () => {
    expect(matchAnswer(prompt, "Гоголл")).toEqual({ how: "fuzzy", index: 2, kind: "list" });
    expect(matchAnswer(prompt, "Лермантов")).toEqual({ how: "fuzzy", index: 1, kind: "list" });
    const done = scoreAccepted({ fuzzy: true, listIndex: 2, mode: "rare", prompt, raw: "Гоголл" });
    expect(done.canonical).toBe("Гоголь");
    expect(done.source).toBe("fuzzy");
  });

  it("does not accept a typo nearest to a reject entry", () => {
    expect(matchAnswer(prompt, "Косова")).toEqual({ kind: "reject", why: "спорная территория" });
    // «бальмон» is one letter from «бальмонт» and three from «бальзак»: the answer is taken.
    expect(matchAnswer(prompt, "Бальмон")).toEqual({ how: "fuzzy", index: 5, kind: "list" });
    // «гогаль» is one letter from both «гоголь» and the reject entry «гогель»: a tie is not accepted.
    expect(matchAnswer(prompt, "Гогаль")).toEqual({ kind: "reject", why: "" });
  });

  it("sends a typo close to two answers to the judge", () => {
    expect(matchAnswer(prompt, "Карамин")).toEqual({ kind: "judge", norm: "карамин" });
  });

  it("cuts one ending from long words", () => {
    expect(stem("пушкина")).toBe("пушкин");
    expect(stem("гоголем")).toBe("гогол");
    expect(stem("нос")).toBe("нос");
    expect(matchAnswer(prompt, "Лермонтовом")).toEqual({ how: "stem", index: 1, kind: "list" });
    expect(matchAnswer(prompt, "Пушкинами")).toEqual({ how: "stem", index: 0, kind: "list" });
  });

  it("leaves unknown answers to the judge", () => {
    expect(matchAnswer(prompt, "Достоевский")).toEqual({ kind: "judge", norm: "достоевский" });
  });
});

describe("krillioner money", () => {
  it("signs sums except zero", () => {
    expect(signedRub("+", 4000)).toBe("+\u00A04\u00A0000\u00A0₽");
    expect(signedRub("-", 0)).toBe("0\u00A0₽");
  });
});

describe("krillioner scoring", () => {
  it("scores list answers by share and gives the golden one the million", () => {
    const done = scoreAccepted({ listIndex: 2, mode: "rare", prompt, raw: "гоголь" });
    expect(done).toMatchObject({ canonical: "Гоголь", golden: true, rub: 1_000_000, step: 15 });
    const plain = scoreAccepted({ listIndex: 1, mode: "rare", prompt, raw: "x" });
    expect(plain.golden).toBe(false);
    expect(plain.step).toBeLessThan(15);
    const common = scoreAccepted({ listIndex: 0, mode: "common", prompt, raw: "пушкин" });
    expect(common).toMatchObject({ rub: 0, step: 15 });
  });

  it("caps new answers of the rare mode and gives step 1 in the common one", () => {
    const verdict = { canonical: "Достоевский", share: 0.3, source: "llm", valid: true } as const;
    expect(scoreAccepted({ listIndex: -1, mode: "rare", prompt, raw: "x", verdict })).toMatchObject(
      {
        rub: 250_000,
        share: 0.002,
        step: 13,
      },
    );
    const rarest = { canonical: "Достоевский", share: 0.0005, source: "llm", valid: true } as const;
    expect(
      scoreAccepted({ listIndex: -1, mode: "rare", prompt, raw: "x", verdict: rarest }),
    ).toMatchObject({
      rub: 1_000_000,
      step: 15,
    });
    expect(
      scoreAccepted({ listIndex: -1, mode: "common", prompt, raw: "x", verdict }),
    ).toMatchObject({
      rub: 999_900,
      step: 1,
    });
  });

  it("pays new answers 1 000 000 from day 9 on, 500 000 when the judge finds them widely known", () => {
    const day9 = { ...prompt, id: "d9r3" };
    const plain = { canonical: "Достоевский", share: 0.0005, source: "llm", valid: true } as const;
    const famous = { ...plain, share: 0.002 } as const;
    const oldRarity2 = { ...plain, share: 0.0013 } as const;
    const score = (p: Prompt, verdict: JudgeVerdict) =>
      scoreAccepted({ listIndex: -1, mode: "rare", prompt: p, raw: "x", verdict });
    expect(score(day9, plain)).toMatchObject({ rub: 1_000_000, step: 15 });
    expect(score(day9, oldRarity2)).toMatchObject({ rub: 1_000_000, step: 15 });
    expect(score(day9, famous)).toMatchObject({ rub: 500_000, step: 14 });
    expect(score({ ...prompt, id: "d8r3" }, oldRarity2)).toMatchObject({ rub: 500_000, step: 14 });
    expect(promptDay("d12c4")).toBe(12);
    expect(promptDay("t1")).toBeNull();
  });

  it("groups list answers by what they paid, golden first, three per sum", () => {
    const tiers = paidTiers(prompt, "rare");
    expect(tiers[0]).toMatchObject({ rub: 1_000_000, step: 15 });
    expect(tiers[0]?.answers[0]?.c).toBe("Гоголь");
    expect(tiers.map((tier) => tier.step)).toEqual(
      [...tiers.map((tier) => tier.step)].sort((a, b) => b - a),
    );
    const many = {
      ...prompt,
      answers: ["а", "б", "в", "г", "д"].map((c, i) => ({ a: [], c, s: 0.3 - i * 0.01 })),
    };
    const [top] = paidTiers({ ...many, golden: null }, "rare");
    expect(top?.answers.map((answer) => answer.c)).toEqual(["а", "б", "в"]);
    expect(top?.more).toBe(2);
    expect(paidTiers(prompt, "common")[0]).toMatchObject({ rub: 0, step: 15 });
  });

  it("gives step 1 when the judge fails", () => {
    const verdict = { canonical: "", share: 0, source: "fallback", valid: true } as const;
    expect(scoreAccepted({ listIndex: -1, mode: "rare", prompt, raw: "x", verdict })).toMatchObject(
      {
        rub: 100,
        source: "fallback",
        step: 1,
      },
    );
  });

  it("closes a timed-out prompt with nothing", () => {
    expect(timedOut("rare")).toMatchObject({ rub: 0, step: 0 });
    expect(timedOut("common")).toMatchObject({ rub: 1_000_000, step: 0 });
  });
});

describe("krillioner ride", () => {
  it("runs the ladder 200 + 80 x step ms", () => {
    expect([ladderRunMs(0), ladderRunMs(1), ladderRunMs(15)]).toEqual([0, 280, 1400]);
  });

  it("shocks on nothing, shrugs below step 10, rejoices from it", () => {
    expect([poseAfter(0), poseAfter(9), poseAfter(10), poseAfter(15)]).toEqual([
      "shock",
      "meh",
      "joy",
      "joy",
    ]);
  });

  it("moves the chair by steps: the same way for every prompt, the palace only with seven top steps", () => {
    expect(ZONES).toHaveLength(10);
    expect(RIDE_PROMPTS).toBe(7);
    expect(routeOf([])).toBe(0);
    expect(routeOf([{ step: 0 }])).toBe(0);
    const top = 9 / 7;
    expect(routeOf([{ step: 15 }])).toBeCloseTo(top);
    expect(routeOf([{ step: 15 }, { step: 15 }]) - routeOf([{ step: 15 }])).toBeCloseTo(top);
    expect(routeOf([{ step: 5 }])).toBeCloseTo(top / 3);
    const leaders = Array.from({ length: 7 }, () => ({ step: 15 }));
    expect(routeOf(leaders)).toBe(9);
    expect(routeOf(leaders.slice(1))).toBeLessThan(9);
  });

  it("flies longer for longer ways, stays for none, at most 7 s", () => {
    expect(flightMs(0.5, 7)).toBe(1650);
    expect(flightMs(2, 15)).toBe(3000);
    expect(flightMs(0, 0)).toBe(0);
    expect(flightMs(9, 15)).toBe(7000);
    expect(rideMs(0, 0)).toBe(900 + 600);
    expect(rideMs(15, 2)).toBe(1400 + 900 + 3000);
  });
});

describe("krillioner clock", () => {
  it("stands still while the judge works, at most 15 s", () => {
    const running = { ...newModeState(), deadlineAt: 30_000 };
    expect(timeLeft(running, 10_000)).toBe(20_000);
    const paused = { ...running, pausedAt: 10_000 };
    expect(timeLeft(paused, 15_000)).toBe(20_000);
    expect(resumeClock(paused, 14_000).deadlineAt).toBe(34_000);
    expect(resumeClock(paused, 40_000).deadlineAt).toBe(45_000);
  });
});

describe("krillioner day file", () => {
  it("parses the shipped day", () => {
    const raw: unknown = JSON.parse(readFileSync("public/games/krillioner/day1.json", "utf8"));
    const day = krillionerDaySchema.parse(raw);
    expect(day.day).toBe(1);
    expect(day.rare).toHaveLength(7);
    expect(day.common).toHaveLength(7);
    expect(day.common.every((each) => each.golden === null)).toBe(true);
  });
});

describe("krillioner picture", () => {
  const rare = [6, 8, 10, 4, 7, 9, 15].map((step, index) => ({
    canonical: `Ответ ${String(index)}`,
    golden: step === 15,
    raw: `ответ ${String(index)}`,
    rub: rareMoney(step),
    share: null,
    source: "list" as const,
    step,
  }));

  it("shows the sum, title, golden count and one column per prompt", () => {
    const card = krillionerCard({
      dayIndex: 1,
      colors: ["red"],
      date: "21 декабря",
      played: [{ answers: rare, mode: "rare" }],
    });
    expect(card.frame.headline).toBe("1\u00A0062\u00A0500\u00A0₽");
    expect(card.frame.caption).toBe("Миллионер");
    expect(card.frame.tone).toBe("ok");
    expect(card.frame.note).toBe("Золотых ответов: 1 из 7");
    expect(card.frame.subtitle).toBe("День 1, 21 декабря");
    expect(card.frame.link).toBe("imangulov.uk/krillioner");
    expect(card.hero).toMatchObject({ kind: "krillioner", top: 15 });
  });

  it("shows the answers, shares and sums on the picture with answers", () => {
    const answers = rare.map((answer, index) =>
      Object.assign({}, answer, { share: index === 0 ? 0.003 : null }),
    );
    const card = krillionerCard({
      dayIndex: 1,
      answers: true,
      colors: ["red"],
      date: "21 декабря",
      played: [
        { answers, mode: "rare" },
        {
          answers: [
            {
              canonical: "",
              golden: false,
              raw: "",
              rub: 0,
              share: null,
              source: "timeout" as const,
              step: 0,
            },
          ],
          mode: "common",
        },
      ],
    });
    expect(card.fileName).toBe("krillioner-1-answers.png");
    expect(card.frame.headline).toBe("1\u00A0062\u00A0500\u00A0₽");
    expect(card.hero).toMatchObject({ kind: "krillioner-rows", top: 15 });
    if (card.hero.kind !== "krillioner-rows") {
      throw new Error("wrong hero");
    }
    const [rareGroup, commonGroup] = card.hero.groups;
    expect(rareGroup?.rows).toHaveLength(7);
    expect(rareGroup?.rows[0]).toMatchObject({ answer: "Ответ 0", color: "red", share: "0,3%" });
    expect(rareGroup?.rows[1]?.share).toBe("");
    expect(rareGroup?.rows[6]?.golden).toBe(true);
    expect(commonGroup?.rows[0]).toMatchObject({
      answer: "Время вышло",
      share: "",
      sum: "0\u00A0₽",
    });
  });

  it("names no answer", () => {
    const card = krillionerCard({
      dayIndex: 1,
      colors: [],
      date: "21 декабря",
      played: [{ answers: rare, mode: "rare" }],
    });
    expect(JSON.stringify(card)).not.toContain("Ответ");
  });
});

describe("krillioner in English", () => {
  const day = krillionerDaySchema.parse(
    JSON.parse(readFileSync("public/games/krillioner/day0.json", "utf8")),
  );
  const [first] = day.rare;

  it("gives every prompt and list answer an English form", () => {
    for (const each of [...day.rare, ...day.common]) {
      expect(each.en?.text).not.toBe("");
      expect(each.answers.every((answer) => answer.en !== undefined && answer.en !== "")).toBe(
        true,
      );
      if (each.golden !== null) {
        expect(each.en?.golden).not.toBe("");
      }
    }
  });

  it("formats pounds and shares the British way", () => {
    expect(formatRub(1_000_000, " ", "en")).toBe("£1,000,000");
    expect(formatRub(100, "\u00A0", "en")).toBe("£100");
    expect(signedRub("+", 4000, "en")).toBe("+\u00A0£4,000");
    expect(signedRub("-", 0, "en")).toBe("£0");
    expect(formatShare(0.012, "en")).toBe("~1.2%");
    expect(formatShare(0.0006, "en")).toBe("under 0.1%");
    expect(shortShare(0.0006, "en")).toBe("<0.1%");
    expect(shortShare(0.0006)).toBe("<0,1%");
  });

  it("names titles and modes in English", () => {
    expect(titleOf("rare", 7_000_000, "en")).toBe("Krillioner");
    expect(titleOf("common", 0, "en")).toBe("The chair stalled");
    expect(
      shareText(
        "https://imangulov.uk/krillioner",
        [{ bank: 126_500, mode: "rare", steps: [6, 8, 10, 4, 7, 9, 11] }],
        "en",
        1,
      ),
    ).toBe("https://imangulov.uk/krillioner #1 Rarest -- £126,500\n🟧🟧🟨🟥🟧🟧🟨");
  });

  it("accepts English answers with the same shares in both languages", () => {
    if (first === undefined) {
      throw new Error("no prompt");
    }
    const english = matchAnswer(first, "Switzerland", "en");
    const russian = matchAnswer(first, "Швейцария", "en");
    expect(english).toEqual(russian);
    expect(matchAnswer(first, "switzerland")).toMatchObject({ kind: "list" });
  });

  it("shows list answers and prompt text in the interface's language", () => {
    if (first === undefined) {
      throw new Error("no prompt");
    }
    expect(canonicalLabel(first, "Швейцария", "en")).toBe("Switzerland");
    expect(canonicalLabel(first, "Швейцария", "ru")).toBe("Швейцария");
    expect(canonicalLabel(first, "Атлантида", "en")).toBe("Атлантида");
    expect(promptWords(first, "en").text).toBe("Name a landlocked country");
    expect(promptWords(first, "ru").text).toBe(first.text);
    expect(commonestAnswers(first, "en")[0]).toBe("Switzerland");
  });

  it("gives English reject reasons in English", () => {
    if (first === undefined) {
      throw new Error("no prompt");
    }
    expect(matchAnswer(first, "Kosovo", "en")).toEqual({
      kind: "reject",
      why: "disputed territory",
    });
    expect(matchAnswer(first, "Косово")).toEqual({ kind: "reject", why: "спорная территория" });
  });

  it("draws the picture in English", () => {
    const card = krillionerCard({
      dayIndex: 1,
      answers: true,
      colors: [],
      date: "21 December",
      day,
      lang: "en",
      played: [
        {
          answers: [
            {
              canonical: "Швейцария",
              golden: false,
              raw: "switzerland",
              rub: 100,
              share: 0.2,
              source: "list",
              step: 1,
            },
          ],
          mode: "rare",
        },
      ],
    });
    expect(card.frame.title).toBe("Who Wants to Be a Krillioner?");
    expect(card.frame.headline).toBe("£100");
    expect(card.frame.subtitle).toBe("Day 1, 21 December");
    if (card.hero.kind !== "krillioner-rows") {
      throw new Error("wrong hero");
    }
    expect(card.hero.groups[0]?.rows[0]).toMatchObject({ answer: "Switzerland", share: "20%" });
  });
});

describe("tables of the day", () => {
  it("sends the money of the day untimed, one table per mode", () => {
    const answers = [{ rub: 1_000_000 }, { rub: 500_000 }, { rub: 0 }];
    expect(tableResultOf("rare", answers)).toEqual({
      archive: false,
      cols: null,
      ms: 0,
      outcome: "solved",
      score: 1_500_000,
    });
    // Common mode: 7 000 000 minus the losses, never below 0.
    expect(tableResultOf("common", answers).score).toBe(5_500_000);
    const misses = Array.from({ length: 8 }, () => ({ rub: 1_000_000 }));
    expect(tableResultOf("common", misses).score).toBe(0);
    expect(KRILLIONER_TABLES).toEqual({ common: "krillioner-common", rare: "krillioner-rare" });
  });
});

describe("modeEvents", () => {
  const prompts = [prompt, prompt];
  const fresh = { ...newModeState(), deadlineAt: 30_000 };
  it("sends day_started once, when the mode starts", () => {
    expect(modeEvents(null, fresh, prompts)).toEqual(["day_started"]);
    expect(modeEvents(fresh, { ...fresh, qi: 1 }, prompts)).toEqual([]);
  });
  it("sends day_finished once, when the last prompt closes", () => {
    const last = { ...fresh, qi: 1 };
    const done = { ...fresh, qi: 2 };
    expect(modeEvents(last, done, prompts)).toEqual(["day_finished"]);
    expect(modeEvents(done, { ...done }, prompts)).toEqual([]);
  });
});
