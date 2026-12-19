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

// Troix: the five steps of the sandbox tutorial (`logic-puzzles/troix/tutorial.js`), word for word.
const TROIX: Lesson = {
  steps: [
    {
      bad: "Пока не то, листайте дальше.",
      good: "Слева от клетки стоят два X подряд, значит третий X ставить нельзя. Справа стоят два O подряд, значит и O ставить нельзя. Остаётся I. Правило пары: после двух одинаковых символов подряд с обеих сторон от пары стоит другой символ.",
      prompt: "В строке из 9 клеток нужно найти клетку, куда подходит только один символ. Кликайте по подсвеченной клетке, пока в ней не появится нужный символ.",
      say: "Пара",
      task: { answer: "I", board: ["XX.OO...."], kind: "symbol", target: [0, 2] },
    },
    {
      bad: "Пока не то, листайте дальше.",
      good: "В строке 3 слева и справа от клетки стоят I: если поставить I в середину, получатся три I подряд. В столбце 2 над клеткой стоят две O подряд, третья O невозможна. Остаётся X. Правило сэндвича: между двумя одинаковыми символами, стоящими через клетку, такой же символ стоять не может.",
      prompt: "Найдите подсвеченную клетку в строке 3 и поставьте в неё нужный символ.",
      say: "Через одну клетку",
      task: { answer: "X", board: [".O.......", ".O.......", "I.I......", ".........", ".........", ".........", ".........", ".........", "........."], kind: "symbol", target: [2, 1] },
    },
    {
      bad: "Пока не то, листайте дальше.",
      good: "В строке на каждый символ приходится по 2 клетки. X уже два, I уже два, значит последняя клетка это O. Правило счёта: если символ уже набрал свою норму в строке или столбце, в остальных клетках его быть не может. Когда в клетке остаётся один вариант, ставим его.",
      prompt: "В строке из 6 клеток осталась одна пустая. Поставьте в неё нужный символ.",
      say: "Счёт",
      task: { answer: "O", board: ["XIXIO."], kind: "symbol", target: [0, 5] },
    },
    {
      bad: "Пока не то, листайте дальше.",
      good: "I уже три (позиции 4, 6, 8), O стоят на позициях 7 и 9, значит осталась одна O. Свободны клетки 1, 2, 3 и 5, в них нужно разместить X, X, X и O. Клетки 1, 2, 3 подряд не могут быть тремя X, значит среди них есть O. Эта единственная O занята, поэтому в клетке 5 стоит X. Перебор строки: выпишите, как можно заполнить оставшиеся клетки одной строки по всем правилам, и оставьте только то, что встречается в каждом варианте.",
      prompt: "Простые правила здесь молчат. Подсвеченная клетка всё равно определяется. Попробуйте понять какая, прежде чем читать объяснение.",
      say: "Перебор строки",
      task: { answer: "X", board: ["...I.IOIO"], kind: "symbol", target: [0, 4] },
    },
    {
      bad: "Пока не то, листайте дальше.",
      good: "Допустим в клетке стоит X. Тогда в столбце 3 два X (строки 3 и 5), а два I уже есть (строки 4 и 6), значит клетки в строках 1 и 2 этого столбца это O. Теперь в строках 1 и 2 по две O, больше O в этих строках нет. Строка 5 тоже закрыта по O. В столбце 2 тогда O можно поставить только в строку 4, а нужно две. Противоречие, значит X в клетке быть не может. Остаётся O. Предположение на один шаг: допустите значение, проведите простые правила, и если получилось противоречие, значение исключено. Глубже одного допущения не нужно.",
      prompt: "Эта клетка решается только догадкой с проверкой. Предположите X в подсвеченной клетке (кликните один раз), посмотрите, к чему это ведёт, затем поставьте то, что остаётся.",
      say: "Предположение",
      task: { answer: "O", board: ["...O..", ".....O", ".X....", "..I...", "O.XIO.", ".II..."], kind: "symbol", target: [2, 2] },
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
    "train-tracks": TRAIN_TRACKS,
    troix: TROIX,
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

const TROIX_EN: Lesson = {
  steps: [
    {
      bad: "Not that one yet, keep cycling.",
      good: "Two X in a row stand to the left of the cell, so a third X is not allowed. Two O in a row stand to the right, so O is not allowed either. I is left. The pair rule: next to two identical symbols in a row, on both sides of the pair, stands a different symbol.",
      prompt: "In a row of 9 cells, find the cell where only one symbol fits. Click the highlighted cell until the right symbol appears.",
      say: "A pair",
      task: { answer: "I", board: ["XX.OO...."], kind: "symbol", target: [0, 2] },
    },
    {
      bad: "Not that one yet, keep cycling.",
      good: "In row 3 there is an I on each side of the cell: an I in the middle would make three I in a row. In column 2 two O stand above the cell, so a third O is impossible. X is left. The sandwich rule: between two identical symbols with one cell between them, the same symbol cannot stand.",
      prompt: "Find the highlighted cell in row 3 and put the right symbol in it.",
      say: "One cell apart",
      task: { answer: "X", board: [".O.......", ".O.......", "I.I......", ".........", ".........", ".........", ".........", ".........", "........."], kind: "symbol", target: [2, 1] },
    },
    {
      bad: "Not that one yet, keep cycling.",
      good: "In a row each symbol gets 2 cells. There are already two X and two I, so the last cell is O. The counting rule: if a symbol has already reached its quota in a row or column, it cannot stand in the other cells. When only one option is left in a cell, place it.",
      prompt: "One empty cell is left in a row of 6. Put the right symbol in it.",
      say: "Counting",
      task: { answer: "O", board: ["XIXIO."], kind: "symbol", target: [0, 5] },
    },
    {
      bad: "Not that one yet, keep cycling.",
      good: "There are already three I (positions 4, 6, 8), and the O stand at positions 7 and 9, so one O is left. Cells 1, 2, 3 and 5 are free, and they must hold X, X, X and O. Cells 1, 2, 3 cannot be three X in a row, so one of them is O. That single O is used up, so cell 5 is X. Trying the row: write out how the remaining cells of one row can be filled under all the rules, and keep only what appears in every variant.",
      prompt: "The simple rules say nothing here. The highlighted cell is still determined. Try to work out which symbol before you read the explanation.",
      say: "Trying the row",
      task: { answer: "X", board: ["...I.IOIO"], kind: "symbol", target: [0, 4] },
    },
    {
      bad: "Not that one yet, keep cycling.",
      good: "Suppose the cell holds X. Then column 3 has two X (rows 3 and 5), and two I are already there (rows 4 and 6), so the cells in rows 1 and 2 of this column are O. Now rows 1 and 2 have two O each, and no more O fit in these rows. Row 5 is also closed for O. In column 2, O can then only go in row 4, but two are needed. A contradiction, so X cannot be in the cell. O is left. A one-step assumption: assume a value, apply the simple rules, and if you get a contradiction, the value is ruled out. Do not go deeper than one assumption.",
      prompt: "This cell can only be solved by guessing and checking. Assume X in the highlighted cell (click once), see where it leads, then put what is left.",
      say: "An assumption",
      task: { answer: "O", board: ["...O..", ".....O", ".X....", "..I...", "O.XIO.", ".II..."], kind: "symbol", target: [2, 2] },
    },
  ],
};

/** Lessons of the English interface (`src/lib/lang.ts`). */
const EN_LESSONS = new Map<string, Lesson>(
  Object.entries({
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS_EN,
    "train-tracks": TRAIN_TRACKS_EN,
    troix: TROIX_EN,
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
