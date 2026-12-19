import type { Lesson } from "@/lib/tutorial";

const KOTORYB: Lesson = {
  steps: [
    {
      bad: "Подсказка: там стоит Эйфелева башня.",
      good: "По категориям называют статью.",
      prompt: "О какой статье речь?",
      say: "Загадана статья Википедии. Даны её категории.",
      show: ["Столицы Франции", "Города на Сене", "Столицы летних Олимпийских игр"],
      task: { answers: ["Париж"], kind: "type", label: "Название статьи" },
    },
    {
      bad: "Второй попытки нет.",
      good: "Одна попытка на статью. Статью можно пропустить.",
      prompt: "Что будет, если ответить неверно?",
      say: "На каждую статью одна попытка.",
      task: {
        correct: 1,
        kind: "choice",
        options: ["Можно попробовать ещё раз", "Попытка сгорит, ответ откроется"],
      },
    },
    {
      bad: "«Питер» и Санкт-Петербург — один город.",
      good: "«Мой ответ верный» даёт полбалла.",
      prompt: "Вы ответили «Питер», а статья — «Санкт-Петербург». Что нажать?",
      say: "Ответ совпал по смыслу, но не засчитан — для этого есть кнопка.",
      task: {
        correct: 0,
        kind: "choice",
        options: ["Мой ответ верный", "Не это имелось в виду"],
      },
    },
  ],
};

const KRUGOZOR: Lesson = {
  steps: [
    {
      bad: "Такой планеты в списке нет. Пример: планета с кольцами.",
      good: "Верные ответы копят шары.",
      prompt: "Назовите любую планету Солнечной системы",
      say: "Четыре викторины в день.",
      task: {
        answers: ["Меркурий", "Венера", "Земля", "Марс", "Юпитер", "Сатурн", "Уран", "Нептун"],
        kind: "type",
        label: "Планета",
      },
    },
    {
      bad: "Ошибка стоит меньше.",
      good: "Ошибка — минус одно сердце. Повтор той же ошибки сердце не снимает.",
      prompt: "У викторины три сердца. Сколько стоит ошибка?",
      say: "У викторины три сердца.",
      task: { correct: 0, kind: "choice", options: ["Одно сердце", "Все три сразу"] },
    },
    {
      bad: "Для победы нужно меньше.",
      good: "Шесть шаров из двенадцати — день пройден.",
      prompt: "Сколько шаров нужно, чтобы взять день?",
      say: "В каждой викторине три шара, всего двенадцать.",
      task: { correct: 1, kind: "choice", options: ["Все 12", "6 из 12"] },
    },
    {
      bad: "Время учитывается последним: сначала шары, потом сердца, потом верные ответы.",
      good: "При равных шарах выше тот, у кого больше сердец, затем больше верных ответов. Время последним.",
      prompt: "У двух игроков по 8 шаров. Кто выше в таблице итогов?",
      say: "Главное в таблице итогов: шары.",
      task: {
        correct: 0,
        kind: "choice",
        options: ["У кого осталось больше сердец", "Кто решил быстрее"],
      },
    },
  ],
};

const KUDA_LETIM: Lesson = {
  steps: [
    {
      bad: "",
      good: "",
      prompt: "Вылет из Москвы. Куда?",
      say: "Загадан город. После каждого перелёта — подсказка.",
      task: {
        correct: null,
        kind: "choice",
        options: ["Лондон", "Каир", "Токио"],
        replies: [
          "Лондон. Первая буква совпала: «Л».",
          "Каир. Буквы не совпали. Загаданный город западнее.",
          "Токио. Буквы не совпали. Загаданный город восточнее.",
        ],
      },
    },
    {
      bad: "Не этот город. Подсказки: на «Л», четыре буквы, Южная Америка.",
      good: "Город найден. В игре 15 перелётов; чем их меньше, тем выше место. Километры не в счёт.",
      prompt: "Город на «Л», четыре буквы, Южная Америка. Куда теперь?",
      say: "Подсказки складываются.",
      task: { correct: 0, kind: "choice", options: ["Лима", "Лион", "Лагос"] },
    },
  ],
};

const AKROSSTIH: Lesson = {
  steps: [
    {
      bad: "Подсказка: светит по ночам и вызывает приливы.",
      good: "Буквы ответа встают на свои номера в сетке.",
      prompt: "Спутник Земли, четыре буквы",
      say: "Сетку открывают ответы на подсказки.",
      task: { answers: ["Луна"], kind: "type", label: "Ответ" },
    },
    {
      bad: "Что делает Луна ночью? Одна буква пропущена.",
      good: "Слово из текста открывает свои буквы в сетке и в ответах подсказок.",
      prompt: "В сетке открыто: «Луна СВЕТ_Т ночью». Какое слово не дописано?",
      say: "В то же поле можно вводить не только ответы, но и слова из скрытого текста.",
      task: { answers: ["Светит"], kind: "type", label: "Слово из текста" },
    },
    {
      bad: "Ключ: первые буквы ответов по порядку.",
      good: "Ключ тоже вводится в поле ответа. Угаданный ключ открывает первую букву каждого ответа.",
      prompt: "Ответы: Луна, Ель, Сом. Какой получился ключ?",
      say: "Ключ складывается из первых букв ответов.",
      task: { correct: 0, kind: "choice", options: ["ЛЕС", "СОЛЬ", "ЛУЧ"] },
    },
  ],
};

const TRAIN_TRACKS: Lesson = {
  steps: [
    {
      bad: "В верхнем ряду и в правом столбце по три клетки с рельсами.",
      good: "Дорога построена. В игре поле больше, правило то же.",
      prompt: "Проведите дорогу от одной отмеченной клетки к другой, от клетки к соседней",
      say: "Числа показывают, сколько клеток с рельсами в ряду и в столбце.",
      task: {
        cols: 3,
        fixed: [0, 8],
        kind: "cells",
        rails: true,
        rows: 3,
        target: [0, 1, 2, 5, 8],
      },
    },
    {
      bad: "Развилок нет.",
      good: "Одна дорога от входа до выхода, без развилок и пересечений.",
      prompt: "Может ли дорога ветвиться?",
      say: "Дорога одна.",
      task: { correct: 1, kind: "choice", options: ["Да, сколько угодно", "Нет, она одна"] },
    },
  ],
};

const BATTLESHIPS: Lesson = {
  steps: [
    {
      bad: "Корабль целиком в одном ряду: числа справа.",
      good: "Корабль найден. В игре их несколько.",
      prompt: "Найдите корабль из трёх клеток",
      say: "Числа показывают, сколько клеток кораблей в ряду и в столбце.",
      task: { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] },
    },
    {
      bad: "Корабли не касаются.",
      good: "Вокруг каждого корабля только вода, даже по диагонали.",
      prompt: "Могут ли корабли касаться друг друга?",
      say: "Корабли стоят отдельно.",
      task: { correct: 0, kind: "choice", options: ["Нет, даже углами", "Да, бортами"] },
    },
  ],
};

const ANAGRAMMA: Lesson = {
  steps: [
    {
      bad: "Подсказка: ловит мышей.",
      good: "Первое слово. В игре таких слов два.",
      prompt: "Домашний зверь, который мурлычет (3 буквы)",
      say: "Слово отгадывают по подсказке.",
      task: { answers: ["Кот"], kind: "type", label: "Слово" },
    },
    {
      bad: "Подсказка: слово начинается на «Т».",
      good: "Два слова по подсказкам, из их букв — третье.",
      prompt: "Соберите из этих букв то, что бежит по проводам",
      say: "Из тех же букв собирают новое слово.",
      task: { answer: "ток", kind: "tiles", letters: ["К", "О", "Т"] },
    },
  ],
};

const ANAGRAM_DAILY: Lesson = {
  steps: [
    {
      bad: "Hint: it chases mice.",
      good: "First word. The real game has two.",
      prompt: "A pet that purrs (3 letters)",
      say: "A word is solved from its clue.",
      task: { answers: ["Cat"], kind: "type", label: "Word" },
    },
    {
      bad: "Hint: it starts with A.",
      good: "Two clue words, then a third from their letters.",
      prompt: "Rearrange these letters into what a performer does on stage",
      say: "A new word is built from the same letters.",
      task: { answer: "act", kind: "tiles", letters: ["C", "A", "T"] },
    },
  ],
};

// Steps of the sandbox's tutorial (`logic-puzzles/nurikabe/index.html`, `#tutorial`); given walls are its `pre`.
const NURIKABE: Lesson = {
  steps: [
    {
      bad: "Единица уже готовый остров: каждая клетка рядом с ней по стороне чёрная.",
      good: "Вокруг каждой единицы стена, и все чёрные клетки соединены в одну группу.",
      prompt: "Закрасьте все клетки рядом с единицами: одно нажатие делает клетку чёрной",
      say: "Число 1 означает остров из одной клетки. Когда остров готов, все его соседи чёрные.",
      task: { grid: [".1.", "...", "1.1"], kind: "islands", solution: ["#1#", "###", "1#1"] },
    },
    {
      bad: "Клетка между двойками чёрная. Двойке нужна одна клетка рядом, всё дальше одного шага от двоек тоже чёрное.",
      good: "Клетки рядом с двойками остаются белыми: они достраивают острова.",
      prompt: "Закрасьте все чёрные клетки",
      say: "Клетка, которая касается двух островов с числами, чёрная: иначе острова сольются. Клетка, до которой не дорастёт ни один остров, тоже чёрная.",
      task: { grid: ["2..", "...", "2.."], kind: "islands", solution: ["2.#", "###", "2.#"] },
    },
    {
      bad: "В квадрате 2x2 в правом верхнем углу три клетки уже чёрные.",
      good: "Белая клетка достраивает остров 2.",
      prompt: "Отметьте белую клетку точкой: два нажатия, правая кнопка мыши или долгое нажатие",
      say: "Чёрные клетки не занимают квадрат 2x2 целиком: если в квадрате три чёрные клетки, четвёртая белая. Белую клетку отмечают точкой.",
      task: { dots: [1], grid: ["2.#", "###", "1#1"], kind: "islands", solution: ["2.#", "###", "1#1"] },
    },
    {
      bad: "Левая чёрная группа отрезана от стены, рядом с ней одна свободная клетка. У тройки свободна только клетка справа.",
      good: "Тройка растёт вправо и вверх: остров из трёх клеток готов.",
      prompt: "Соедините стену и отметьте точкой клетку, через которую растёт тройка",
      say: "Если чёрная группа выходит к остальной стене только через одну клетку, эта клетка чёрная. Если острову некуда расти, кроме одной клетки, она белая.",
      task: {
        dots: [15],
        grid: ["1##1", "#1##", "##..", "1#3."],
        kind: "islands",
        solution: ["1##1", "#1##", "###.", "1#3."],
      },
    },
    {
      bad: "Если левая верхняя клетка чёрная, нижняя часть стены оказывается отрезанной. Значит, остров 3 растёт вверх.",
      good: "Остров 3: тройка и две клетки над ней. Поле решено.",
      prompt: "Отметьте точками остров 3 и закрасьте остальные клетки",
      say: "Когда простые приёмы не помогают, предположите цвет клетки и пройдите цепочку выводов. Если вышло противоречие, у клетки другой цвет.",
      task: { dots: [0, 1], grid: ["..#", "3.#", ".#1"], kind: "islands", solution: ["..#", "3##", "##1"] },
    },
  ],
};

const LESSONS = new Map<string, Lesson>(
  Object.entries({
    akrosstih: AKROSSTIH,
    anagramma: ANAGRAMMA,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS,
    kotoryb: KOTORYB,
    krugozor: KRUGOZOR,
    "kuda-letim": KUDA_LETIM,
    nurikabe: NURIKABE,
    "train-tracks": TRAIN_TRACKS,
  }),
);

const TRAIN_TRACKS_EN: Lesson = {
  steps: [
    {
      bad: "The top row and the right column each have three track pieces.",
      good: "The line is built. The real board is bigger, the rule is the same.",
      prompt: "Draw the line from one marked cell to the other, from cell to neighbouring cell",
      say: "The numbers count the track pieces in each row and column.",
      task: {
        cols: 3,
        fixed: [0, 8],
        kind: "cells",
        rails: true,
        rows: 3,
        target: [0, 1, 2, 5, 8],
      },
    },
    {
      bad: "No forks.",
      good: "One line from entrance to exit, with no forks or crossings.",
      prompt: "Can the line fork?",
      say: "There is one line.",
      task: { correct: 1, kind: "choice", options: ["Yes, as much as it likes", "No, it is one line"] },
    },
  ],
};

const BATTLESHIPS_EN: Lesson = {
  steps: [
    {
      bad: "The whole ship is in one row: see the numbers on the right.",
      good: "Ship found. The real game has several.",
      prompt: "Find the ship of three cells",
      say: "The numbers count the ship cells in each row and column.",
      task: { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] },
    },
    {
      bad: "Ships do not touch.",
      good: "Every ship is surrounded by water, diagonally too.",
      prompt: "Can ships touch each other?",
      say: "Ships stand apart.",
      task: { correct: 0, kind: "choice", options: ["No, not even at the corners", "Yes, side by side"] },
    },
  ],
};

const NURIKABE_EN: Lesson = {
  steps: [
    {
      bad: "A 1 is already a finished island: every cell next to it by a side is black.",
      good: "Every 1 has a wall around it, and all black cells are joined in one group.",
      prompt: "Paint every cell next to a 1: one tap makes a cell black",
      say: "A 1 means an island of one cell. Once an island is finished, all its neighbors are black.",
      task: { grid: [".1.", "...", "1.1"], kind: "islands", solution: ["#1#", "###", "1#1"] },
    },
    {
      bad: "The cell between the 2s is black. A 2 needs one cell next to it, so everything farther than one step from the 2s is black too.",
      good: "The cells next to the 2s stay white: they complete the islands.",
      prompt: "Paint all the black cells",
      say: "A cell that touches two numbered islands is black: otherwise the islands would merge. A cell no island can grow to is black too.",
      task: { grid: ["2..", "...", "2.."], kind: "islands", solution: ["2.#", "###", "2.#"] },
    },
    {
      bad: "In the 2x2 square in the top right corner, three cells are already black.",
      good: "The white cell completes island 2.",
      prompt: "Mark the white cell with a dot: two taps, right click or a long press",
      say: "Black cells never fill a whole 2x2 square: if a square has three black cells, the fourth is white. A white cell is marked with a dot.",
      task: { dots: [1], grid: ["2.#", "###", "1#1"], kind: "islands", solution: ["2.#", "###", "1#1"] },
    },
    {
      bad: "The left black group is cut off from the wall and has one free cell next to it. The 3 has only the cell on its right free.",
      good: "The 3 grows to the right and up: the island of three cells is finished.",
      prompt: "Join the wall and dot the cell the 3 grows through",
      say: "If a black group can reach the rest of the wall through only one cell, that cell is black. If an island can grow only through one cell, that cell is white.",
      task: {
        dots: [15],
        grid: ["1##1", "#1##", "##..", "1#3."],
        kind: "islands",
        solution: ["1##1", "#1##", "###.", "1#3."],
      },
    },
    {
      bad: "If the top left cell were black, the bottom part of the wall would be cut off. So island 3 grows up.",
      good: "Island 3: the 3 and the two cells above it. The board is solved.",
      prompt: "Dot island 3 and paint the other cells",
      say: "When the simple tricks do not help, assume a color for a cell and follow the conclusions. If they reach a contradiction, the cell has the other color.",
      task: { dots: [0, 1], grid: ["..#", "3.#", ".#1"], kind: "islands", solution: ["..#", "3##", "##1"] },
    },
  ],
};

/** Lessons of the English interface (`src/lib/lang.ts`). */
const EN_LESSONS = new Map<string, Lesson>(
  Object.entries({
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS_EN,
    nurikabe: NURIKABE_EN,
    "train-tracks": TRAIN_TRACKS_EN,
  }),
);

/** Ids of the games that have an interactive lesson. */
export const LESSON_GAMES: ReadonlyArray<string> = [...LESSONS.keys()];

/**
 * Finds the interactive «Как играть» of a game.
 *
 * @param game - Game id, as on the hub.
 * @param lang - Language of the game's interface; the English lessons cover the English games.
 * @returns The lesson, or null when the game only has written rules.
 */
export function lessonOf(game: string, lang = "ru"): Lesson | null {
  if (lang === "en") {
    return EN_LESSONS.get(game) ?? null;
  }
  return LESSONS.get(game) ?? null;
}
