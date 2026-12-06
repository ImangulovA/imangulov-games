import { fromLatinKeys } from "@/lib/games/latin-keys";

// Lenient answer matching shared by the typed-answer games (owner 2026-12-06: accepting a wrong answer
// is much better than rejecting a right one). Builds on Кругозор's original rules (krugozor logic.js
// norm / numeral / matches) and widens them:
// - case, ё/е, й/и, э/е, ъ/ь, doubled letters, punctuation and spaces do not matter;
// - «Пётр I», «Пётр 1», «Пётр первый» are one answer; only a different number blocks a typo;
// - typos: 1 from 5 letters (стол/стон/сток stay apart, owner 2026-12-06), 2 from 7, 3 from 11,
//   a swap of two neighbours counts as one;
// - word order does not matter, extra words are fine, and the first or last name alone is enough
//   («Толстой» for «Лев Толстой», «Лавлейс» for «Лавлейс, Ада»);
// - text typed on an English layout, and Latin spelling of a Russian name («Tolstoy»).

const ROMAN = /^m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/u;
const ROMAN_VALUE = new Map(Object.entries({ c: 100, d: 500, i: 1, l: 50, m: 1000, v: 5, x: 10 }));
const ORDINAL_STEMS = [
  "перв",
  "втор",
  "трет",
  "четверт",
  "пят",
  "шест",
  "седьм",
  "восьм",
  "девят",
  "десят",
  "одиннадцат",
  "двенадцат",
  "тринадцат",
  "четырнадцат",
  "пятнадцат",
  "шестнадцат",
  "семнадцат",
  "восемнадцат",
  "девятнадцат",
  "двадцат",
];
const ORDINAL = new RegExp(
  `^(${ORDINAL_STEMS.join("|")})(ый|ий|ой|ая|ое|ые|ого|ому|ым|ом|ую|ых|ыми|ья|ье|ьи|ьего|ьему|ьим|ьем|ьей|ью|ьих|ьими)$`,
  "u",
);
const PUNCTUATION = /[«»"“”'’‘ʼ`.,!?:;()[\]\-–—_&+*#№]/gu;
const VARIANT_SPLIT = /→|—|\/|\(|\)/u;
const LATIN_LETTER = /[a-z]/iu;
const CYRILLIC = /[а-яё]/iu;
const DIGITS = /\d+/gu;
const NUMBER = /^\d+$/u;
const NAME_LENGTH = 4;
const TYPO_ONE = 5;
const TYPO_TWO = 7;
const TYPO_THREE = 11;
const TRANSLIT = new Map(
  Object.entries({
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ж: "zh",
    з: "z",
    и: "i",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sh",
    ы: "i",
    ь: "",
    ю: "yu",
    я: "ya",
  }),
);

function romanToInt(word: string): number {
  let total = 0;
  for (let i = 0; i < word.length; i += 1) {
    const value = ROMAN_VALUE.get(word.charAt(i)) ?? 0;
    const next = ROMAN_VALUE.get(word.charAt(i + 1)) ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

/**
 * Turns «первый», «I» and «1» after a name into the same digits (krugozor logic.js numeral).
 *
 * @param word - One lower-case word.
 * @returns Digits for a Roman numeral or ordinal, else the word.
 */
export function numeral(word: string): string {
  // Ukrainian/Belarusian І typed instead of Latin I
  const latin = word.replaceAll("і", "i");
  if (ROMAN.test(latin)) {
    return String(romanToInt(latin));
  }
  const stem = ORDINAL.exec(word)?.[1];
  return stem === undefined ? word : String(ORDINAL_STEMS.indexOf(stem) + 1);
}

/**
 * Typos allowed for an answer of this length.
 *
 * @param length - Letters in the right answer.
 * @returns How many edits still count as right.
 */
export function typoTolerance(length: number): number {
  if (length >= TYPO_THREE) {
    return 3;
  }
  if (length >= TYPO_TWO) {
    return 2;
  }
  return length >= TYPO_ONE ? 1 : 0;
}

/**
 * Edit distance where a swap of two neighbouring letters is one edit (optimal string alignment).
 *
 * @param a - One text.
 * @param b - Other text.
 * @returns Number of edits.
 */
export function typoDistance(a: string, b: string): number {
  let before: Array<number> = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      let best = Math.min(
        (previous[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (same ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, (before[j - 2] ?? 0) + 1);
      }
      row.push(best);
    }
    before = previous;
    previous = row;
  }
  return previous[b.length] ?? 0;
}

function within(typed: string, right: string): boolean {
  return typed === right || typoDistance(typed, right) <= typoTolerance(right.length);
}

function collapse(word: string): string {
  return word.replaceAll(/(.)\1+/gu, "$1");
}

/**
 * Splits text into folded words: lower case, ё/э as е, й as и, ъ as ь, numerals as digits, no doubled letters.
 *
 * @param text - Answer or guess.
 * @returns Words.
 */
export function looseWords(text: string): Array<string> {
  return text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll(PUNCTUATION, " ")
    .split(/\s+/u)
    .filter((word) => word !== "")
    .map((word) =>
      collapse(numeral(word).replaceAll("э", "е").replaceAll("й", "и").replaceAll("ъ", "ь")),
    );
}

function latinFold(word: string): string {
  let out = "";
  for (const char of word) {
    out += TRANSLIT.get(char) ?? char;
  }
  return collapse(
    out
      .replaceAll("kh", "h")
      .replaceAll("ph", "f")
      .replaceAll("ck", "k")
      .replaceAll("w", "v")
      .replaceAll("x", "ks")
      .replaceAll(/[jy]/gu, "i"),
  );
}

function digitsOf(words: ReadonlyArray<string>): string {
  return (words.join(" ").match(DIGITS) ?? []).join(",");
}

function closeWords(typed: ReadonlyArray<string>, right: ReadonlyArray<string>): boolean {
  if (typed.length === 0 || right.length === 0) {
    return false;
  }
  const typedDigits = digitsOf(typed);
  const rightDigits = digitsOf(right);
  if (typedDigits !== "" && rightDigits !== "" && typedDigits !== rightDigits) {
    return false;
  }
  if (
    within(typed.join(""), right.join("")) ||
    within(typed.toSorted().join(""), right.toSorted().join(""))
  ) {
    return true;
  }
  const found = (word: string, among: ReadonlyArray<string>): boolean =>
    among.some((other) => within(word, other));
  // every word of the answer is there, maybe with extra words
  if (right.every((word) => found(word, typed))) {
    return true;
  }
  // part of the answer, holding its first or last name
  const names = right.filter((word) => word.length >= NAME_LENGTH && !NUMBER.test(word));
  const ends = [names[0], names.at(-1)].filter((word) => word !== undefined);
  return (
    typed.every((word) => found(word, right)) &&
    ends.some((end) => typed.some((word) => within(word, end)))
  );
}

/**
 * Says whether a typed answer should count, leaning hard towards yes.
 *
 * @param guess - Typed answer.
 * @param answer - Right answer; either side of «→», «—», «/» or a bracket also counts.
 * @returns True when the answer is accepted.
 */
export function lenientMatch(guess: string, answer: string): boolean {
  const typed = [looseWords(guess)];
  if (LATIN_LETTER.test(guess)) {
    typed.push(looseWords(guess).map((word) => latinFold(word)));
  }
  // typed on an English layout: only when there is no Russian letter at all
  if (!CYRILLIC.test(guess)) {
    typed.push(looseWords(fromLatinKeys(guess)));
  }
  const variants = [answer, ...answer.split(VARIANT_SPLIT)].map((part) => looseWords(part));
  const rights = [...variants, ...variants.map((words) => words.map((word) => latinFold(word)))];
  return typed.some((words) => rights.some((right) => closeWords(words, right)));
}
