import { KAKURO_LESSON, KAKURO_LESSON_EN } from "@/lib/games/kakuro-lesson";
import type { Lesson, Step } from "@/lib/tutorial";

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

// First steps of the logic-puzzle lessons: the goal, the rules with their terms, a solved board (tester feedback,
// 2026-12-22: the lessons used words such as «остров» and «стена» that only the written rules explained).
const TROIX_BOARD = ["OXIOIX", "IXOOXI", "IOXXIO", "OOIXXI", "XIOIOX", "XIXIOO"];
const ISLANDS_GRID = ["2..1", "....", "3..2", "...."];
const ISLANDS_SOLUTION = ["2.#1", "####", "3.#2", ".##."];
const STARS_REGIONS = ["AABBB", "AABCC", "DABCC", "DDDEC", "DEEEE"];
const STARS_MARKS = ["*____", "__*__", "____*", "_*___", "___*_"];
const AKARI_SOLUTION = ["L.1.L", "#.L.#", "L.2.L", "#.L.#", "L.1.L"];

const TROIX_GOAL: Step = {
  bad: "",
  good: "",
  prompt: "Цель: заполнить всё поле символами X, O и I",
  say: "",
  task: {
    caption:
      "Так выглядит решённое поле 6 на 6. Дальше 5 приёмов на маленьких полях: ставьте символ и нажимайте «Проверить». Нажатие на клетку листает X, O, I, пусто; промежуточный символ ошибкой не считается.",
    example: { board: TROIX_BOARD, kind: "symbol" },
    kind: "goal",
    rules: [
      "В каждой клетке стоит один из трёх символов: X, O или I. Часть символов дана с самого начала.",
      "Три одинаковых символа подряд стоять не могут: ни в строке, ни в столбце.",
      "В каждой строке и в каждом столбце всех символов поровну: на поле 6 на 6 по 2 каждого, на поле 9 на 9 по 3.",
      "Решение всегда одно, угадывать не нужно: каждый символ следует из правил.",
    ],
  },
};

const TROIX_GOAL_EN: Step = {
  bad: "",
  good: "",
  prompt: "Goal: fill the whole board with X, O and I",
  say: "",
  task: {
    caption:
      "This is a solved 6 by 6 board. Next come 5 tricks on small boards: put a symbol in and press Check. A tap cycles X, O, I, empty; a symbol on the way is not a mistake.",
    example: { board: TROIX_BOARD, kind: "symbol" },
    kind: "goal",
    rules: [
      "Every cell holds one of three symbols: X, O or I. Some symbols are given from the start.",
      "Three identical symbols never stand in a row, neither in a row nor in a column.",
      "Every row and every column has the same number of each symbol: 2 of each on a 6 by 6 board, 3 on a 9 by 9 board.",
      "There is always exactly one solution, so no guessing: every symbol follows from the rules.",
    ],
  },
};

const NURIKABE_GOAL: Step = {
  bad: "",
  good: "",
  prompt: "Цель: закрасить часть клеток так, чтобы вокруг чисел остались острова нужного размера",
  say: "",
  task: {
    caption:
      "Так выглядит решённое поле: острова 2, 1, 3 и 2, вокруг них одна стена. Нажатие закрашивает клетку, второе ставит точку (так отмечают белую клетку), третье стирает.",
    example: { grid: ISLANDS_GRID, kind: "islands", solution: ISLANDS_SOLUTION },
    kind: "goal",
    rules: [
      "Закрашенные клетки называются стеной, остальные клетки белые.",
      "Остров: группа белых клеток, соединённых сторонами. В каждом острове ровно одно число, и клеток в нём столько, сколько говорит число.",
      "Разные острова касаются друг друга только углами.",
      "Стена одна: все закрашенные клетки соединены сторонами, по диагонали не считается.",
      "В стене нет квадратов 2 на 2 из закрашенных клеток.",
    ],
  },
};

const NURIKABE_GOAL_EN: Step = {
  bad: "",
  good: "",
  prompt: "Goal: shade some cells so that islands of the right size stay around the numbers",
  say: "",
  task: {
    caption:
      "This is a solved board: islands of 2, 1, 3 and 2, one wall around them. A tap shades a cell, a second tap puts a dot (that marks a white cell), a third clears it.",
    example: { grid: ISLANDS_GRID, kind: "islands", solution: ISLANDS_SOLUTION },
    kind: "goal",
    rules: [
      "Shaded cells are called the wall; the other cells are white.",
      "An island is a group of white cells joined by their sides. Every island has exactly one number and as many cells as that number says.",
      "Different islands touch each other only at the corners.",
      "There is one wall: all shaded cells are joined by their sides; diagonals do not count.",
      "The wall has no 2 by 2 squares of shaded cells.",
    ],
  },
};

const STARS_GOAL: Step = {
  bad: "",
  good: "",
  prompt: "Цель: расставить звёзды",
  say: "",
  task: {
    caption:
      "Решённое поле поменьше: по 1 звезде в каждой строке, столбце и области. В обучении ответ проверяет кнопка «Проверить», красная подсветка появляется только после неверной проверки.",
    example: { kind: "stars", marks: STARS_MARKS, regions: STARS_REGIONS },
    kind: "goal",
    rules: [
      "Толстые линии делят поле на области.",
      "В каждой строке, в каждом столбце и в каждой области стоит одинаковое число звёзд: в головоломках по 2.",
      "Звёзды не касаются друг друга, даже по диагонали.",
      "Точкой отмечают клетку, где звезды точно нет. Точки помогают вам, на решение они не влияют.",
    ],
  },
};

const STARS_GOAL_EN: Step = {
  bad: "",
  good: "",
  prompt: "Goal: place the stars",
  say: "",
  task: {
    caption:
      "A smaller solved board: 1 star in every row, column and region. In the tutorial the Check button judges the answer; red marks show only after a wrong check.",
    example: { kind: "stars", marks: STARS_MARKS, regions: STARS_REGIONS },
    kind: "goal",
    rules: [
      "Thick lines split the board into regions.",
      "Every row, every column and every region holds the same number of stars: 2 in the puzzles.",
      "Stars never touch each other, not even diagonally.",
      "A dot marks a cell that surely has no star. Dots help you; they do not count towards the solution.",
    ],
  },
};

const AKARI_GOAL: Step = {
  bad: "",
  good: "",
  prompt: "Цель: осветить все белые клетки лампочками",
  say: "",
  task: {
    caption:
      "Так выглядит решённое поле: все белые клетки освещены, рядом с каждой единицей 1 лампочка, рядом с двойкой 2.",
    example: { kind: "akari", solution: AKARI_SOLUTION },
    kind: "goal",
    rules: [
      "Лампочка освещает свою клетку и светит по строке и по столбцу во все стороны, пока не упрётся в чёрную клетку или край поля.",
      "Каждая белая клетка должна быть освещена.",
      "Две лампочки не должны освещать друг друга.",
      "Число в чёрной клетке говорит, сколько лампочек стоит рядом с ней: сверху, снизу, слева и справа. Рядом с чёрной клеткой без числа лампочек может быть сколько угодно.",
      "Точкой отмечают клетку, где лампочки точно нет.",
    ],
  },
};

const AKARI_GOAL_EN: Step = {
  bad: "",
  good: "",
  prompt: "Goal: light up every white cell with bulbs",
  say: "",
  task: {
    caption:
      "This is a solved board: every white cell is lit, each 1 has 1 bulb next to it, the 2 has 2.",
    example: { kind: "akari", solution: AKARI_SOLUTION },
    kind: "goal",
    rules: [
      "A bulb lights its own cell and shines along its row and column in every direction until it hits a black cell or the edge.",
      "Every white cell must be lit.",
      "Two bulbs must not light each other.",
      "A number in a black cell says how many bulbs stand next to it: above, below, left and right. A black cell without a number can have any number of bulbs next to it.",
      "A dot marks a cell that surely has no bulb.",
    ],
  },
};

// Troix: the goal, then the five steps of the sandbox tutorial (`logic-puzzles/troix/tutorial.js`); the player finds
// the cell where the step allows it and checks the symbol with «Проверить» (tester feedback, 2026-12-22).
const TROIX: Lesson = {
  steps: [
    TROIX_GOAL,
    {
      bad: "Клетка та, а символ другой. С одной стороны от клетки два X подряд, с другой два O подряд.",
      good: "Слева от клетки стоят два X подряд, значит третий X ставить нельзя. Справа стоят два O подряд, значит и O ставить нельзя. Остаётся I. Правило пары: после двух одинаковых символов подряд с обеих сторон от пары стоит другой символ.",
      prompt:
        "В этой строке из 9 клеток есть клетка, куда подходит только один символ. Найдите её, поставьте символ и нажмите «Проверить».",
      say: "Пара",
      task: { answer: "I", board: ["XX.OO...."], find: true, kind: "symbol", target: [0, 2] },
    },
    {
      bad: "Клетка та, а символ другой. Проверьте соседей по строке и две клетки над ней в столбце.",
      good: "В строке 3 слева и справа от клетки стоят I: если поставить I в середину, получатся три I подряд. В столбце 2 над клеткой стоят две O подряд, третья O невозможна. Остаётся X. Правило сэндвича: между двумя одинаковыми символами, стоящими через клетку, такой же символ стоять не может.",
      prompt:
        "В строке 3 есть клетка, куда подходит только один символ. Учитывайте и строку, и столбец. Поставьте символ и нажмите «Проверить».",
      say: "Через одну клетку",
      task: {
        answer: "X",
        board: [
          ".O.......",
          ".O.......",
          "I.I......",
          ".........",
          ".........",
          ".........",
          ".........",
          ".........",
          ".........",
        ],
        find: true,
        kind: "symbol",
        target: [2, 1],
      },
    },
    {
      bad: "Посчитайте символы: в строке из 6 клеток по 2 каждого.",
      good: "В строке на каждый символ приходится по 2 клетки. X уже два, I уже два, значит последняя клетка это O. Правило счёта: если символ уже набрал свою норму в строке или столбце, в остальных клетках его быть не может. Когда в клетке остаётся один вариант, ставим его.",
      prompt:
        "В строке из 6 клеток осталась одна пустая. Поставьте в неё нужный символ и нажмите «Проверить».",
      say: "Счёт",
      task: { answer: "O", board: ["XIXIO."], find: true, kind: "symbol", target: [0, 5] },
    },
    {
      bad: "Клетка та, а символ другой. Посчитайте, каких символов строке ещё не хватает: по 3 каждого.",
      good: "I уже три (позиции 4, 6, 8), O стоят на позициях 7 и 9, значит осталась одна O. Свободны клетки 1, 2, 3 и 5, в них нужно разместить X, X, X и O. Клетки 1, 2, 3 подряд не могут быть тремя X, значит среди них есть O. Эта единственная O занята, поэтому в клетке 5 стоит X. Перебор строки: выпишите, как можно заполнить оставшиеся клетки одной строки по всем правилам, и оставьте только то, что встречается в каждом варианте.",
      prompt:
        "Простые правила здесь молчат, но одна из пустых клеток всё равно определяется. Найдите её и поставьте символ.",
      say: "Перебор строки",
      task: { answer: "X", board: ["...I.IOIO"], find: true, kind: "symbol", target: [0, 4] },
    },
    {
      bad: "Допустите X и пройдите по столбцу 3, затем по строкам 1 и 2: где-то не хватит места для O.",
      good: "Допустим в клетке стоит X. Тогда в столбце 3 два X (строки 3 и 5), а два I уже есть (строки 4 и 6), значит клетки в строках 1 и 2 этого столбца это O. Теперь в строках 1 и 2 по две O, больше O в этих строках нет. Строка 5 тоже закрыта по O. В столбце 2 тогда O можно поставить только в строку 4, а нужно две. Противоречие, значит X в клетке быть не может. Остаётся O. Предположение на один шаг: допустите значение, проведите простые правила, и если получилось противоречие, значение исключено. Глубже одного допущения не нужно.",
      prompt:
        "Подсвеченная клетка решается только догадкой с проверкой. Мысленно поставьте в неё X, посмотрите, к чему это ведёт, затем поставьте то, что остаётся, и нажмите «Проверить».",
      say: "Предположение",
      task: {
        answer: "O",
        board: ["...O..", ".....O", ".X....", "..I...", "O.XIO.", ".II..."],
        kind: "symbol",
        target: [2, 2],
      },
    },
  ],
};

/** Akari, after the sandbox tutorial (`logic-puzzles/akari/index.html`): the goal, then small boards the player solves
 * and checks; `moves` is the worked solution shown after the check. */
const AKARI: Lesson = {
  steps: [
    AKARI_GOAL,
    {
      bad: "Не всё по правилам. Посмотрите на двойку в углу: сколько у неё белых соседей?",
      good: "Приём: если число равно количеству свободных соседей, лампочки идут во все. Когда число набрано (или это ноль), игра сама ставит точки в остальных соседей.",
      prompt: "Ноль и угловая двойка",
      say: "Число в чёрной клетке показывает, сколько лампочек стоит в соседних клетках: сверху, снизу, слева и справа. Диагонали не считаются. Рядом с нулём лампочек нет, поэтому его соседей игра сразу закрыла точками.",
      task: {
        grid: ["0..", "...", "..2"],
        kind: "akari",
        moves: [
          {
            col: 2,
            mark: "bulb",
            row: 1,
            why: "У двойки в углу только две соседние белые клетки, а нужно две лампочки. Значит лампочка в обеих.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 2,
            why: "Вторая соседняя клетка двойки: тоже лампочка. Все клетки освещены.",
          },
        ],
      },
    },
    {
      bad: "Не всё по правилам. Начните с угловой двойки, потом найдите клетку, которую ещё никто не освещает.",
      good: "Приём: найдите тёмную клетку и посчитайте, откуда её можно осветить. Остался один вариант: ставьте лампочку.",
      prompt: "Клетка, которую может осветить только одна лампочка",
      say: "Каждая белая клетка должна быть освещена. Иногда осветить клетку может лишь один вариант. Тогда лампочка стоит именно там.",
      task: {
        grid: ["2..", "...", "..."],
        kind: "akari",
        moves: [
          {
            col: 1,
            mark: "bulb",
            row: 0,
            why: "Угловая двойка: обе соседние клетки получают лампочки.",
          },
          { col: 0, mark: "bulb", row: 1, why: "Вторая соседняя клетка двойки: лампочка." },
          {
            col: 2,
            mark: "bulb",
            row: 2,
            why: "Правый нижний угол пока тёмный. Его строку и колонку уже закрывают соседние клетки, все они освещены и лампочек там быть не может. Осветить угол может только он сам: ставим лампочку.",
          },
        ],
      },
    },
    {
      bad: "Не всё по правилам. Начните с диагоналей тройки: лампочек там быть не может.",
      good: "Приём: клетки по диагонали от тройки отмечаем точками сразу, как только увидели тройку.",
      prompt: "Тройка и её диагонали",
      say: "Тройке нужны три лампочки из четырёх соседей. Лампочка в клетке по диагонали от тройки осветила бы сразу двух её соседей (они в одной строке или колонке с этой клеткой), и до трёх не добрать. Поэтому диагонали тройки всегда пустые.",
      task: {
        grid: ["....", ".3..", "....", "1..."],
        kind: "akari",
        moves: [
          { col: 0, mark: "dot", row: 0, why: "Диагональ тройки: точка." },
          { col: 2, mark: "dot", row: 0, why: "Диагональ тройки: точка." },
          { col: 0, mark: "dot", row: 2, why: "Диагональ тройки: точка." },
          { col: 2, mark: "dot", row: 2, why: "Диагональ тройки: точка." },
          {
            col: 1,
            mark: "bulb",
            row: 3,
            why: "У единицы внизу слева два соседа. Верхний уже с точкой, значит лампочка справа от неё.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 0,
            why: "Клетку под тройкой освещает нижняя лампочка, поэтому там нет места ещё одной. Остальные три соседа тройки получают лампочки. Первая: сверху.",
          },
          { col: 0, mark: "bulb", row: 1, why: "Вторая лампочка тройки: слева." },
          { col: 2, mark: "bulb", row: 1, why: "Третья лампочка тройки: справа." },
          {
            col: 3,
            mark: "bulb",
            row: 2,
            why: "Остался один тёмный участок: клетка в правой колонке. Осветить её может только она сама.",
          },
        ],
      },
    },
    {
      bad: "Не всё по правилам. Посчитайте общих соседей двойки и единицы: лампочка в них не больше одной.",
      good: "Приём: если у двух чисел есть общие соседние клетки, считаем их вместе. Лампочек в общих клетках не больше, чем разрешает меньшее число.",
      prompt: "Единица по диагонали от двойки",
      say: "Двойка в центре и единица по диагонали от неё делят две соседние клетки. В этих двух клетках может быть не больше одной лампочки (единица разрешает одну). Значит остальные лампочки двойки стоят вне этой пары.",
      task: {
        grid: ["....", ".1..", "..2.", "..1."],
        kind: "akari",
        moves: [
          {
            col: 3,
            mark: "bulb",
            row: 2,
            why: "У двойки три свободных соседа. Два из них общие с единицей, и там не больше одной лампочки. Значит третий сосед двойки (справа) получает лампочку.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 3,
            why: "У нижней единицы осталось два соседа. Правый освещён лампочкой сверху, там лампочки быть не может. Значит лампочка слева.",
          },
          {
            col: 2,
            mark: "bulb",
            row: 1,
            why: "Нижняя лампочка освещает клетку слева от двойки. У двойки остаётся один вариант для второй лампочки: сверху.",
          },
          {
            col: 0,
            mark: "bulb",
            row: 0,
            why: "Верхний левый угол ещё тёмный, и осветить его может только он сам.",
          },
        ],
      },
    },
    {
      bad: "Не всё по правилам. Посмотрите на клетку под нулём: откуда её можно осветить?",
      good: "Приём: пробная лампочка. Нашли противоречие: ставьте точку. Не нашли: ничего не меняйте, берите другую клетку.",
      prompt: "Пробная лампочка",
      say: "Когда прямых ходов нет, возьмите свободную клетку и представьте в ней лампочку. Если из неё сразу следует противоречие (какая-то клетка остаётся без света или число перебирается), здесь точка.",
      task: {
        grid: ["....", "...0", "..1.", "...."],
        kind: "akari",
        moves: [
          {
            col: 3,
            mark: "bulb",
            row: 3,
            why: "Клетку под нулём может осветить только нижний угол: слева чёрная единица. Ставим лампочку.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 2,
            why: "Нижняя лампочка освещает клетку под единицей, значит единица берёт клетку слева.",
          },
          {
            col: 0,
            mark: "dot",
            row: 0,
            why: "Пробуем лампочку в верхнем левом углу: она осветит верхнюю строку и левую колонку, и клетку слева от нуля не осветит никто. Противоречие, значит здесь точка.",
          },
          {
            col: 2,
            mark: "bulb",
            row: 0,
            why: "Теперь клетку слева от нуля можно осветить только сверху: лампочка.",
          },
          {
            col: 0,
            mark: "bulb",
            row: 1,
            why: "Последняя тёмная клетка: левая колонка. Лампочка.",
          },
        ],
      },
    },
  ],
};

// Steps of the sandbox's tutorial (`logic-puzzles/nurikabe/index.html`, `#tutorial`); given walls are its `pre`.
const NURIKABE: Lesson = {
  steps: [
    NURIKABE_GOAL,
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
      task: {
        dots: [1],
        grid: ["2.#", "###", "1#1"],
        kind: "islands",
        solution: ["2.#", "###", "1#1"],
      },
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
      task: {
        dots: [0, 1],
        grid: ["..#", "3.#", ".#1"],
        kind: "islands",
        solution: ["..#", "3##", "##1"],
      },
    },
  ],
};

// «Звёздная битва»: the prototype's onboarding (logic-puzzles/star-battle/onboarding.json), boards with 1 star per line.
const STARS_NOTE =
  "Нажатие по кругу: пусто, звезда, точка. Правая кнопка мыши или долгое нажатие: точка. В обучении поля маленькие, по 1 звезде. В головоломках по 2 звезды в каждой строке, столбце и области; приёмы те же.";

const STAR_BATTLE: Lesson = {
  steps: [
    STARS_GOAL,
    {
      bad: "Не всё верно. Сверьте подсвеченные клетки с заданием; красным выделено то, что нарушает правила.",
      good: "Звёзды не касаются друг друга, даже по диагонали, поэтому все 8 соседей звезды пустые. Точка значит: здесь звезды нет.",
      prompt:
        "Зелёная область состоит из одной клетки (строка 4, столбец 2). Звезда в ней обязана стоять: нажимайте на клетку, пока не появится звезда. Затем поставьте точку на клетку прямо над звездой (строка 3, столбец 2).",
      say: "Звезда и её соседи",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CAAB", "CAAB", "CDAB"],
        stars: 1,
        targets: [
          { col: 1, mark: "star", row: 3 },
          { col: 1, mark: "dot", row: 2 },
        ],
      },
    },
    {
      bad: "Не всё верно. Сверьте подсвеченные клетки с заданием; красным выделено то, что нарушает правила.",
      good: "В каждой строке, столбце и области ровно одна звезда. Когда она найдена, остальные клетки этого ряда пусты. Обратное тоже верно: если свободных клеток столько, сколько ещё нужно звёзд, во все них ставьте звёзды.",
      prompt:
        "Звезда в строке 4 и в столбце 2 уже есть. Поставьте точки на оставшиеся свободные клетки строки 4 (столбец 4) и столбца 2 (строки 1 и 2).",
      say: "Готовая строка и готовый столбец",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "xxx_", "x*x_"],
        regions: ["AAAB", "CAAB", "CAAB", "CDAB"],
        stars: 1,
        targets: [
          { col: 3, mark: "dot", row: 3 },
          { col: 1, mark: "dot", row: 0 },
          { col: 1, mark: "dot", row: 1 },
        ],
      },
    },
    {
      bad: "Не всё верно. Сверьте подсвеченные клетки с заданием; красным выделено то, что нарушает правила.",
      good: "Какую бы клетку жёлтой области ни выбрала звезда, клетка строки 3, столбца 2 окажется её соседом. Значит, она пуста в любом случае. Тот же приём работает для частей области, влезающих в квадрат 2x2: звезда в таком квадрате одна, и остальные клетки квадрата, не принадлежащие области, пусты.",
      prompt:
        "Жёлтая область занимает левый столбец со строки 2 по строку 4 и клетку правее нижней (строка 4, столбец 2). Звезда будет в одной из этих четырёх клеток. Поставьте точку на клетку строки 3, столбца 2: она соседняя со всеми четырьмя.",
      say: "Общий сосед",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CABB", "CADB", "CCDB"],
        stars: 1,
        targets: [{ col: 1, mark: "dot", row: 2 }],
      },
    },
    {
      bad: "Не всё верно. Сверьте подсвеченные клетки с заданием; красным выделено то, что нарушает правила.",
      good: "Звезда столбца 1 обязательно стоит в розовой области, а у области звезда одна. Значит, остальные клетки розовой области (вне столбца 1) пусты.",
      prompt:
        "Весь столбец 1 лежит в розовой области. Поставьте точку на клетку розовой области вне этого столбца: строка 1, столбец 2.",
      say: "Ряд целиком внутри области",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "____", "____"],
        regions: ["AABC", "ABBC", "ABDC", "ADDD"],
        stars: 1,
        targets: [{ col: 1, mark: "dot", row: 0 }],
      },
    },
    {
      bad: "Не всё верно. Сверьте подсвеченные клетки с заданием; красным выделено то, что нарушает правила.",
      good: "Два столбца дают две звезды, и обе лежат в голубой и сиреневой областях. Но у этих двух областей ровно две звезды на двоих, значит, все они в столбцах 4 и 5. Остальные клетки этих областей пусты. Такой приём называется сговором контейнеров; он работает и для строк.",
      prompt:
        "Столбцы 4 и 5 целиком лежат в двух областях: голубой и сиреневой. Поставьте точки на клетки сиреневой области вне этих столбцов: строка 4 столбец 3, строка 5 столбцы 2 и 3.",
      say: "Сговор областей",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["_____", "_____", "_____", "_____", "_____"],
        regions: ["AAABB", "ACCBB", "DCCBE", "DDEBE", "DEEEE"],
        stars: 1,
        targets: [
          { col: 2, mark: "dot", row: 3 },
          { col: 1, mark: "dot", row: 4 },
          { col: 2, mark: "dot", row: 4 },
        ],
      },
    },
  ],
};

/** No-break space inside sums, as the game writes them (`formatRub`). */
const NB = "\u00A0";

/*
 * «Кто хочет стать криллионером?» (purgatory): examples from day 0 (`public/games/krillioner/day0.json`, prompts d0r4
 * and d0c5), priced by `rareStep` / `commonStep` in `src/lib/games/krillioner.ts`.
 */
const KRILLIONER: Lesson = {
  steps: [
    {
      bad: "Гитару называют чаще, поэтому она дешевле.",
      good: `Варган: 125${NB}000${NB}₽, гитара: 300${NB}₽. Редкость считается по ответам других игроков.`,
      prompt: "«Назовите музыкальный инструмент». Какой ответ дороже?",
      say: "Самый редкий: чем реже верный ответ, тем выше ступень и больше денег.",
      task: { correct: 1, kind: "choice", options: ["Гитара", "Варган"] },
    },
    {
      bad: "Ключи называют чаще телефона.",
      good: `Ключи: самый частый ответ, 0${NB}₽. Телефон: второй, минус 500${NB}000${NB}₽.`,
      prompt: "«Назовите вещь, которую чаще всего теряют». Какой ответ ничего не стоит?",
      say: `Самый частый: наоборот. В банке 7${NB}000${NB}000${NB}₽, бесплатен только самый частый ответ.`,
      task: { correct: 0, kind: "choice", options: ["Ключи", "Телефон"] },
    },
    {
      bad: "Ответ не из списка сначала проверяет судья.",
      good: `Верный новый ответ засчитан. В «Самом редком» он приносит миллион, а если судья сочтёт его общеизвестным, 500${NB}000${NB}₽.`,
      prompt: "Верного ответа нет в нашем списке. Что с ним будет?",
      say: "30 секунд на задание, попыток сколько угодно.",
      task: { correct: 0, kind: "choice", options: ["Его проверит судья", "Не засчитан"] },
    },
    {
      // Amal 2026-12-21: a description instead of a name does not count; Onoda held out ~29 years (en.wikipedia).
      bad: "Описание не засчитывается, даже если оно верное: нужно имя.",
      good: "Хироо Онода: имя, засчитано. Описание того же человека судья не примет.",
      prompt: "«Назовите исторического персонажа». Какой ответ засчитают?",
      say: "Нужно имя или название. Описание вместо имени не засчитывается.",
      task: {
        correct: 0,
        kind: "choice",
        options: [
          "Хироо Онода",
          "Японский солдат, который партизанил в лесу почти 30 лет, не зная, что война закончилась",
        ],
      },
    },
  ],
};

const KRILLIONER_EN: Lesson = {
  steps: [
    {
      bad: "Guitar is named more often, so it pays less.",
      good: "Jew's harp: £125,000; guitar: £300. Rarity is measured by other players' answers.",
      prompt: "“Name a musical instrument”. Which answer pays more?",
      say: "Rarest: the rarer a valid answer, the higher the step and the money.",
      task: { correct: 1, kind: "choice", options: ["Guitar", "Jew's harp"] },
    },
    {
      bad: "Keys are named more often than a phone.",
      good: "Keys: the top answer, £0. Phone: second, minus £500,000.",
      prompt: "“Name something people lose most often”. Which answer costs nothing?",
      say: "Most common: the opposite. The bank starts at £7,000,000; only the top answer costs nothing.",
      task: { correct: 0, kind: "choice", options: ["Keys", "Phone"] },
    },
    {
      bad: "An answer off the list goes to the judge first.",
      good: "A valid new answer counts. In Rarest it wins the million, or £500,000 if the judge finds it widely known.",
      prompt: "A valid answer is not on our list. What happens to it?",
      say: "30 seconds per prompt, as many tries as you like.",
      task: { correct: 0, kind: "choice", options: ["A judge checks it", "It does not count"] },
    },
    {
      bad: "A description does not count, even a correct one: name them.",
      good: "Hiroo Onoda: a name, accepted. The judge will not take a description of the same man.",
      prompt: "“Name a historical figure”. Which answer counts?",
      say: "Give a name. A description instead of a name does not count.",
      task: {
        correct: 0,
        kind: "choice",
        options: [
          "Hiroo Onoda",
          "The Japanese soldier who fought on in the jungle for almost 30 years, not knowing the war was over",
        ],
      },
    },
  ],
};

const LESSONS = new Map<string, Lesson>(
  Object.entries({
    akari: AKARI,
    akrosstih: AKROSSTIH,
    anagramma: ANAGRAMMA,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS,
    kakuro: KAKURO_LESSON,
    kotoryb: KOTORYB,
    krillioner: KRILLIONER,
    krugozor: KRUGOZOR,
    "kuda-letim": KUDA_LETIM,
    nurikabe: NURIKABE,
    "star-battle": STAR_BATTLE,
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
      task: {
        correct: 1,
        kind: "choice",
        options: ["Yes, as much as it likes", "No, it is one line"],
      },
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
      task: {
        correct: 0,
        kind: "choice",
        options: ["No, not even at the corners", "Yes, side by side"],
      },
    },
  ],
};

const TROIX_EN: Lesson = {
  steps: [
    TROIX_GOAL_EN,
    {
      bad: "Right cell, wrong symbol. Two X in a row stand on one side of the cell, two O in a row on the other.",
      good: "Two X in a row stand to the left of the cell, so a third X is not allowed. Two O in a row stand to the right, so O is not allowed either. I is left. The pair rule: next to two identical symbols in a row, on both sides of the pair, stands a different symbol.",
      prompt:
        "This row of 9 cells has a cell where only one symbol fits. Find it, put the symbol in and press Check.",
      say: "A pair",
      task: { answer: "I", board: ["XX.OO...."], find: true, kind: "symbol", target: [0, 2] },
    },
    {
      bad: "Right cell, wrong symbol. Check its neighbours in the row and the two cells above it in the column.",
      good: "In row 3 there is an I on each side of the cell: an I in the middle would make three I in a row. In column 2 two O stand above the cell, so a third O is impossible. X is left. The sandwich rule: between two identical symbols with one cell between them, the same symbol cannot stand.",
      prompt:
        "Row 3 has a cell where only one symbol fits. Mind both the row and the column. Put the symbol in and press Check.",
      say: "One cell apart",
      task: {
        answer: "X",
        board: [
          ".O.......",
          ".O.......",
          "I.I......",
          ".........",
          ".........",
          ".........",
          ".........",
          ".........",
          ".........",
        ],
        find: true,
        kind: "symbol",
        target: [2, 1],
      },
    },
    {
      bad: "Count the symbols: a row of 6 has 2 of each.",
      good: "In a row each symbol gets 2 cells. There are already two X and two I, so the last cell is O. The counting rule: if a symbol has already reached its quota in a row or column, it cannot stand in the other cells. When only one option is left in a cell, place it.",
      prompt: "One empty cell is left in a row of 6. Put the right symbol in it and press Check.",
      say: "Counting",
      task: { answer: "O", board: ["XIXIO."], find: true, kind: "symbol", target: [0, 5] },
    },
    {
      bad: "Right cell, wrong symbol. Count which symbols the row still lacks: 3 of each.",
      good: "There are already three I (positions 4, 6, 8), and the O stand at positions 7 and 9, so one O is left. Cells 1, 2, 3 and 5 are free, and they must hold X, X, X and O. Cells 1, 2, 3 cannot be three X in a row, so one of them is O. That single O is used up, so cell 5 is X. Trying the row: write out how the remaining cells of one row can be filled under all the rules, and keep only what appears in every variant.",
      prompt:
        "The simple rules say nothing here, but one of the empty cells is still determined. Find it and put the symbol in.",
      say: "Trying the row",
      task: { answer: "X", board: ["...I.IOIO"], find: true, kind: "symbol", target: [0, 4] },
    },
    {
      bad: "Assume X and follow column 3, then rows 1 and 2: somewhere there is no room left for O.",
      good: "Suppose the cell holds X. Then column 3 has two X (rows 3 and 5), and two I are already there (rows 4 and 6), so the cells in rows 1 and 2 of this column are O. Now rows 1 and 2 have two O each, and no more O fit in these rows. Row 5 is also closed for O. In column 2, O can then only go in row 4, but two are needed. A contradiction, so X cannot be in the cell. O is left. A one-step assumption: assume a value, apply the simple rules, and if you get a contradiction, the value is ruled out. Do not go deeper than one assumption.",
      prompt:
        "The highlighted cell can only be solved by guessing and checking. Imagine X in it, see where it leads, then put what is left and press Check.",
      say: "An assumption",
      task: {
        answer: "O",
        board: ["...O..", ".....O", ".X....", "..I...", "O.XIO.", ".II..."],
        kind: "symbol",
        target: [2, 2],
      },
    },
  ],
};

/** Akari, English, after the same sandbox tutorial. */
const AKARI_EN: Lesson = {
  steps: [
    AKARI_GOAL_EN,
    {
      bad: "Not everything follows the rules. Look at the 2 in the corner: how many white neighbours does it have?",
      good: "Trick: if the number equals the count of free neighbors, put bulbs in all of them. When a number is reached (or it is a zero), the game puts dots in the other neighbors by itself.",
      prompt: "Zero and the corner 2",
      say: "The number in a black cell shows how many bulbs stand in the cells next to it: above, below, left and right. Diagonals do not count. A zero has no bulbs next to it, so the game has already marked its neighbors with dots.",
      task: {
        grid: ["0..", "...", "..2"],
        kind: "akari",
        moves: [
          {
            col: 2,
            mark: "bulb",
            row: 1,
            why: "A corner 2 has only two white neighbors, and it needs two bulbs. So both get a bulb.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 2,
            why: "The second neighbor of the 2: a bulb too. Every cell is lit.",
          },
        ],
      },
    },
    {
      bad: "Not everything follows the rules. Start with the corner 2, then find a cell that nothing lights yet.",
      good: "Trick: find a dark cell and count where it can be lit from. Only one option left: place a bulb.",
      prompt: "A cell that only one bulb can light",
      say: "Every white cell must be lit. Sometimes only one option can light a cell. Then the bulb goes exactly there.",
      task: {
        grid: ["2..", "...", "..."],
        kind: "akari",
        moves: [
          { col: 1, mark: "bulb", row: 0, why: "Corner 2: both neighbors get bulbs." },
          { col: 0, mark: "bulb", row: 1, why: "The second neighbor of the 2: a bulb." },
          {
            col: 2,
            mark: "bulb",
            row: 2,
            why: "The bottom right corner is still dark. Its row and column are already covered by cells that are lit and cannot hold a bulb. Only the corner itself can light it: place a bulb.",
          },
        ],
      },
    },
    {
      bad: "Not everything follows the rules. Start with the diagonals of the 3: no bulb can stand there.",
      good: "Trick: mark the cells diagonal to a 3 with dots as soon as you see the 3.",
      prompt: "The 3 and its diagonals",
      say: "A 3 needs three bulbs out of four neighbors. A bulb on a diagonal of the 3 would light two of its neighbors at once (they share a row or column with that cell), and you could not reach three. So the diagonals of a 3 are always empty.",
      task: {
        grid: ["....", ".3..", "....", "1..."],
        kind: "akari",
        moves: [
          { col: 0, mark: "dot", row: 0, why: "Diagonal of the 3: a dot." },
          { col: 2, mark: "dot", row: 0, why: "Diagonal of the 3: a dot." },
          { col: 0, mark: "dot", row: 2, why: "Diagonal of the 3: a dot." },
          { col: 2, mark: "dot", row: 2, why: "Diagonal of the 3: a dot." },
          {
            col: 1,
            mark: "bulb",
            row: 3,
            why: "The 1 at the bottom left has two neighbors. The upper one already has a dot, so the bulb goes in the cell to its right.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 0,
            why: "The bottom bulb lights the cell under the 3, so there is no room for another bulb there. The other three neighbors of the 3 get bulbs. First: above.",
          },
          { col: 0, mark: "bulb", row: 1, why: "Second bulb of the 3: left." },
          { col: 2, mark: "bulb", row: 1, why: "Third bulb of the 3: right." },
          {
            col: 3,
            mark: "bulb",
            row: 2,
            why: "One dark area is left: a cell in the right column. Only that cell itself can light it.",
          },
        ],
      },
    },
    {
      bad: "Not everything follows the rules. Count the neighbours the 2 and the 1 share: they hold at most one bulb.",
      good: "Trick: if two numbers share neighboring cells, count those cells together. The shared cells hold no more bulbs than the smaller number allows.",
      prompt: "A 1 diagonal to a 2",
      say: "The 2 in the middle and the 1 diagonal to it share two neighboring cells. Those two cells can hold at most one bulb (the 1 allows one). So the other bulbs of the 2 go outside this pair.",
      task: {
        grid: ["....", ".1..", "..2.", "..1."],
        kind: "akari",
        moves: [
          {
            col: 3,
            mark: "bulb",
            row: 2,
            why: "The 2 has three free neighbors. Two of them are shared with the 1, and they hold at most one bulb. So the third neighbor of the 2 (on the right) gets a bulb.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 3,
            why: "The bottom 1 has two neighbors left. The right one is lit by the bulb above, so it cannot hold a bulb. The bulb goes on the left.",
          },
          {
            col: 2,
            mark: "bulb",
            row: 1,
            why: "The bottom bulb lights the cell to the left of the 2. The 2 has one option left for its second bulb: above.",
          },
          {
            col: 0,
            mark: "bulb",
            row: 0,
            why: "The top left corner is still dark, and only that cell itself can light it.",
          },
        ],
      },
    },
    {
      bad: "Not everything follows the rules. Look at the cell below the 0: where can it be lit from?",
      good: "Trick: the trial bulb. Found a contradiction: place a dot. Found none: change nothing and try another cell.",
      prompt: "A trial bulb",
      say: "When there are no direct moves, take an empty cell and imagine a bulb in it. If that leads straight to a contradiction (some cell stays dark or a number is exceeded), this cell gets a dot.",
      task: {
        grid: ["....", "...0", "..1.", "...."],
        kind: "akari",
        moves: [
          {
            col: 3,
            mark: "bulb",
            row: 3,
            why: "Only the bottom corner can light the cell under the 0: the 1 on the left is a black cell. Place a bulb.",
          },
          {
            col: 1,
            mark: "bulb",
            row: 2,
            why: "The bottom bulb lights the cell under the 1, so the 1 takes the cell on its left.",
          },
          {
            col: 0,
            mark: "dot",
            row: 0,
            why: "Try a bulb in the top left corner: it lights the top row and the left column, and nobody lights the cell to the left of the 0. Contradiction, so this cell gets a dot.",
          },
          {
            col: 2,
            mark: "bulb",
            row: 0,
            why: "Now the cell to the left of the 0 can only be lit from above: a bulb.",
          },
          { col: 0, mark: "bulb", row: 1, why: "The last dark cell: the left column. A bulb." },
        ],
      },
    },
  ],
};

const NURIKABE_EN: Lesson = {
  steps: [
    NURIKABE_GOAL_EN,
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
      task: {
        dots: [1],
        grid: ["2.#", "###", "1#1"],
        kind: "islands",
        solution: ["2.#", "###", "1#1"],
      },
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
      task: {
        dots: [0, 1],
        grid: ["..#", "3.#", ".#1"],
        kind: "islands",
        solution: ["..#", "3##", "##1"],
      },
    },
  ],
};

const STARS_NOTE_EN =
  "Each click cycles through: empty, star, dot. Right mouse button or long press: dot. In the tutorial the boards are small, with 1 star each. In the puzzles there are 2 stars in every row, column and region; the tricks are the same.";

const STAR_BATTLE_EN: Lesson = {
  steps: [
    STARS_GOAL_EN,
    {
      bad: "Not quite. Compare the highlighted cells with the task; red marks what breaks a rule.",
      good: "Stars do not touch each other, even diagonally, so all 8 neighbors of a star are empty. A dot means: no star here.",
      prompt:
        "The green region is a single cell (row 4, column 2). A star must stand in it: click the cell until a star appears. Then put a dot on the cell right above the star (row 3, column 2).",
      say: "A star and its neighbors",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CAAB", "CAAB", "CDAB"],
        stars: 1,
        targets: [
          { col: 1, mark: "star", row: 3 },
          { col: 1, mark: "dot", row: 2 },
        ],
      },
    },
    {
      bad: "Not quite. Compare the highlighted cells with the task; red marks what breaks a rule.",
      good: "Each row, column and region has exactly one star. When it is found, the other cells of that line are empty. The reverse also holds: if the number of free cells equals the number of stars still needed, put stars in all of them.",
      prompt:
        "The star in row 4 and in column 2 is already there. Put dots on the remaining free cells of row 4 (column 4) and of column 2 (rows 1 and 2).",
      say: "A finished row and a finished column",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "xxx_", "x*x_"],
        regions: ["AAAB", "CAAB", "CAAB", "CDAB"],
        stars: 1,
        targets: [
          { col: 3, mark: "dot", row: 3 },
          { col: 1, mark: "dot", row: 0 },
          { col: 1, mark: "dot", row: 1 },
        ],
      },
    },
    {
      bad: "Not quite. Compare the highlighted cells with the task; red marks what breaks a rule.",
      good: "Whichever cell of the yellow region the star picks, the cell in row 3, column 2 is its neighbor. So it is empty in any case. The same trick works for parts of a region that fit in a 2x2 square: such a square holds one star, and the cells of the square that do not belong to the region are empty.",
      prompt:
        "The yellow region fills the left column from row 2 to row 4, plus the cell to the right of the bottom one (row 4, column 2). The star will be in one of these four cells. Put a dot on the cell in row 3, column 2: it touches all four.",
      say: "A shared neighbor",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CABB", "CADB", "CCDB"],
        stars: 1,
        targets: [{ col: 1, mark: "dot", row: 2 }],
      },
    },
    {
      bad: "Not quite. Compare the highlighted cells with the task; red marks what breaks a rule.",
      good: "The star of column 1 must stand in the pink region, and a region has one star. So the other cells of the pink region (outside column 1) are empty.",
      prompt:
        "The whole of column 1 lies in the pink region. Put a dot on the cell of the pink region outside this column: row 1, column 2.",
      say: "A line entirely inside a region",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "____", "____"],
        regions: ["AABC", "ABBC", "ABDC", "ADDD"],
        stars: 1,
        targets: [{ col: 1, mark: "dot", row: 0 }],
      },
    },
    {
      bad: "Not quite. Compare the highlighted cells with the task; red marks what breaks a rule.",
      good: "Two columns hold two stars, and both lie in the light blue and lilac regions. But these two regions have exactly two stars between them, so all of them are in columns 4 and 5. The other cells of these regions are empty. This trick works for rows too.",
      prompt:
        "Columns 4 and 5 lie entirely inside two regions: light blue and lilac. Put dots on the cells of the lilac region outside these columns: row 4 column 3, row 5 columns 2 and 3.",
      say: "Regions teaming up",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["_____", "_____", "_____", "_____", "_____"],
        regions: ["AAABB", "ACCBB", "DCCBE", "DDEBE", "DEEEE"],
        stars: 1,
        targets: [
          { col: 2, mark: "dot", row: 3 },
          { col: 1, mark: "dot", row: 4 },
          { col: 2, mark: "dot", row: 4 },
        ],
      },
    },
  ],
};

/** Lessons of the English interface (`src/lib/lang.ts`). */
const EN_LESSONS = new Map<string, Lesson>(
  Object.entries({
    akari: AKARI_EN,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS_EN,
    nurikabe: NURIKABE_EN,
    "star-battle": STAR_BATTLE_EN,
    kakuro: KAKURO_LESSON_EN,
    krillioner: KRILLIONER_EN,
    "train-tracks": TRAIN_TRACKS_EN,
    troix: TROIX_EN,
  }),
);

/** Ids of the games that have an interactive lesson: every hub game and the purgatory games built into the site. */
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
