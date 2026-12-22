/**
 * Link previews (og:title, og:description) for each game and the hub.
 *
 * Messengers fetch a page without the language cookie, so a preview cannot follow the reader's
 * language. Games playable in both languages get both lines, "Russian / English"; a game in one
 * language gets that language only, so nobody is promised a version that does not exist.
 */

export type PreviewKey =
  | "acrosstikh"
  | "akari"
  | "anagram-daily"
  | "battleships"
  | "destination_unknown"
  | "hub"
  | "kakuro"
  | "kotoryb"
  | "krillioner"
  | "krugozor"
  | "nurikabe"
  | "ru-anagram-daily"
  | "star-battle"
  | "train-tracks"
  | "troix";

interface Preview {
  description: string;
  title: string;
}

/**
 * Joins the Russian and English line of a game that has both.
 *
 * @param ru - Russian title and line.
 * @param en - English title and line.
 * @returns One preview with both languages.
 */
function both(ru: Preview, en: Preview): Preview {
  return {
    description: `${ru.description} / ${en.description}`,
    title: ru.title === en.title ? ru.title : `${ru.title} / ${en.title}`,
  };
}

export const PREVIEWS: Readonly<Record<PreviewKey, Preview>> = {
  acrosstikh: {
    description: "Первые буквы ответов сложатся в скрытый факт.",
    title: "Акросстих",
  },
  akari: both(
    { description: "Осветите поле лампочками.", title: "Akari" },
    { description: "Light up the board with bulbs.", title: "Akari" },
  ),
  "anagram-daily": {
    description: "Two clues, two words: anagram them into a third.",
    title: "Anagram Daily",
  },
  battleships: both(
    { description: "Найдите флот по подсказкам.", title: "Морской бой" },
    { description: "Find the fleet from the clues.", title: "Battleships" },
  ),
  destination_unknown: {
    description: "Найдите загаданный город по подсказкам.",
    title: "Куда летим?",
  },
  hub: both(
    { description: "Новые головоломки каждый день.", title: "Игры дня" },
    { description: "New puzzles every day.", title: "Daily games" },
  ),
  kakuro: both(
    { description: "Кроссворд из цифр.", title: "Какуро" },
    { description: "A crossword of digits.", title: "Kakuro" },
  ),
  kotoryb: {
    description: "Угадайте статью Википедии по её категориям.",
    title: "Которыб",
  },
  krillioner: both(
    {
      description: "Дайте редкий ответ: чем реже, тем больше денег.",
      title: "Кто хочет стать криллионером?",
    },
    {
      description: "Give a rare answer: the rarer, the richer.",
      title: "Who Wants to Be a Krillioner?",
    },
  ),
  krugozor: {
    description: "Четыре короткие викторины: соберите 6 шаров из 12.",
    title: "Кругозор",
  },
  nurikabe: both(
    { description: "Острова и стена по числам.", title: "Нурикаби" },
    { description: "Islands and a wall from the numbers.", title: "Nurikabe" },
  ),
  "ru-anagram-daily": {
    description: "Две подсказки, два слова: соберите из их букв третье.",
    title: "Анаграмма дня",
  },
  "star-battle": both(
    { description: "Звёзды в каждой строке и столбце, не касаясь.", title: "Звёздная битва" },
    { description: "Stars in every row and column, none touching.", title: "Star Battle" },
  ),
  "train-tracks": both(
    { description: "Проложите дорогу от входа до выхода.", title: "Рельсы-рельсы" },
    { description: "Lay one line from entrance to exit.", title: "Train Tracks" },
  ),
  troix: both(
    { description: "Головоломка из X, O и I.", title: "Troix" },
    { description: "A puzzle of X, O and I.", title: "Troix" },
  ),
};

/**
 * The og:title and og:description tags of a page.
 *
 * @param key - Game (or the hub) the page belongs to.
 * @returns Meta entries for the route's head().
 */
export function previewMeta(key: PreviewKey): Array<{ content: string; property: string }> {
  const preview = PREVIEWS[key];
  return [
    { content: preview.title, property: "og:title" },
    { content: preview.description, property: "og:description" },
  ];
}
