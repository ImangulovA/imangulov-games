import { describe, expect, it } from "vitest";

import { lenientMatch, typoDistance } from "@/lib/games/lenient";

describe("lenientMatch", () => {
  it("ignores case, ё/е, й/и, э/е, doubled letters and punctuation", () => {
    expect(lenientMatch("ЧОРНАЯ ДЫРА", "Чёрная дыра")).toBe(true);
    expect(lenientMatch("Китаи", "Китай")).toBe(true);
    expect(lenientMatch("Мон Сен Мишель", "Мон-Сен-Мишель")).toBe(true);
    expect(lenientMatch("Гаррри Потер", "Гарри Поттер")).toBe(true);
  });

  it("forgives typos and swapped neighbours", () => {
    expect(lenientMatch("Достаевский", "Достоевский")).toBe(true);
    expect(lenientMatch("Боилвия", "Боливия")).toBe(true);
    expect(lenientMatch("Шекспир", "Шиллер")).toBe(false);
  });

  it("four letters or fewer must be exact", () => {
    expect(lenientMatch("стол", "стон")).toBe(false);
    expect(lenientMatch("сток", "стол")).toBe(false);
    expect(lenientMatch("вода", "пищевая сода")).toBe(false);
    expect(lenientMatch("Парж", "Париж")).toBe(true);
  });

  it("word order, extra words and a surname alone are fine", () => {
    expect(lenientMatch("Ада Лавлейс", "Лавлейс, Ада")).toBe(true);
    expect(lenientMatch("Лавлейс", "Лавлейс, Ада")).toBe(true);
    expect(lenientMatch("Александр Бородин", "Бородин, Александр Порфирьевич")).toBe(true);
    expect(lenientMatch("Толстой", "Лев Толстой")).toBe(true);
    expect(lenientMatch("Лев Николаевич Толстой", "Лев Толстой")).toBe(true);
    expect(lenientMatch("Касабланка", "Касабланка (фильм)")).toBe(true);
    expect(lenientMatch("Порфирьевич", "Бородин, Александр Порфирьевич")).toBe(true);
  });

  it("numbers: Roman, ordinal and digits agree; a different number never passes", () => {
    expect(lenientMatch("Пётр первый", "Пётр I")).toBe(true);
    expect(lenientMatch("Пётр", "Пётр I")).toBe(true);
    expect(lenientMatch("Пётр II", "Пётр I")).toBe(false);
    expect(lenientMatch("Half Life 2", "Half-Life 2")).toBe(true);
    expect(lenientMatch("Half-Life 3", "Half-Life 2")).toBe(false);
  });

  it("English layout and Latin spelling of a Russian name", () => {
    expect(lenientMatch("rbnfq", "Китай")).toBe(true);
    expect(lenientMatch("Tolstoy", "Лев Толстой")).toBe(true);
    expect(lenientMatch("Tchaikovsky", "Чайковский")).toBe(true);
    expect(lenientMatch("the last of us", "The Last of Us")).toBe(true);
  });

  it("empty text never counts", () => {
    expect(lenientMatch("", "Китай")).toBe(false);
    expect(lenientMatch(" ,. ", "Китай")).toBe(false);
  });

  it("a swap of two letters is one edit", () => {
    expect(typoDistance("ab", "ba")).toBe(1);
    expect(typoDistance("кот", "кит")).toBe(1);
  });
});
