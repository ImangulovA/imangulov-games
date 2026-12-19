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

// «Звёздная битва»: the prototype's onboarding (logic-puzzles/star-battle/onboarding.json), boards with 1 star per line.
const STARS_NOTE = "Нажатие по кругу: пусто, звезда, точка. Правая кнопка мыши или долгое нажатие: точка. В обучении поля маленькие, по 1 звезде. В головоломках по 2 звезды в каждой строке, столбце и области; приёмы те же.";

const STAR_BATTLE: Lesson = {
  steps: [
    {
      bad: "Подсвеченные клетки ещё ждут своих отметок.",
      good: "Звёзды не касаются друг друга, даже по диагонали, поэтому все 8 соседей звезды пустые. Точка значит: здесь звезды нет.",
      prompt: "Зелёная область состоит из одной клетки (строка 4, столбец 2). Звезда в ней обязана стоять: нажимайте на клетку, пока не появится звезда. Затем поставьте точку на клетку прямо над звездой (строка 3, столбец 2).",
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
      bad: "Подсвеченные клетки ещё ждут своих отметок.",
      good: "В каждой строке, столбце и области ровно одна звезда. Когда она найдена, остальные клетки этого ряда пусты. Обратное тоже верно: если свободных клеток столько, сколько ещё нужно звёзд, во все них ставьте звёзды.",
      prompt: "Звезда в строке 4 и в столбце 2 уже есть. Поставьте точки на оставшиеся свободные клетки строки 4 (столбец 4) и столбца 2 (строки 1 и 2).",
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
      bad: "Подсвеченные клетки ещё ждут своих отметок.",
      good: "Какую бы клетку жёлтой области ни выбрала звезда, клетка строки 3, столбца 2 окажется её соседом. Значит, она пуста в любом случае. Тот же приём работает для частей области, влезающих в квадрат 2x2: звезда в таком квадрате одна, и остальные клетки квадрата, не принадлежащие области, пусты.",
      prompt: "Жёлтая область занимает левый столбец со строки 2 по строку 4 и клетку правее нижней (строка 4, столбец 2). Звезда будет в одной из этих четырёх клеток. Поставьте точку на клетку строки 3, столбца 2: она соседняя со всеми четырьмя.",
      say: "Общий сосед",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CABB", "CADB", "CCDB"],
        stars: 1,
        targets: [
          { col: 1, mark: "dot", row: 2 },
        ],
      },
    },
    {
      bad: "Подсвеченные клетки ещё ждут своих отметок.",
      good: "Звезда столбца 1 обязательно стоит в розовой области, а у области звезда одна. Значит, остальные клетки розовой области (вне столбца 1) пусты.",
      prompt: "Весь столбец 1 лежит в розовой области. Поставьте точку на клетку розовой области вне этого столбца: строка 1, столбец 2.",
      say: "Ряд целиком внутри области",
      task: {
        kind: "stars",
        note: STARS_NOTE,
        pre: ["____", "____", "____", "____"],
        regions: ["AABC", "ABBC", "ABDC", "ADDD"],
        stars: 1,
        targets: [
          { col: 1, mark: "dot", row: 0 },
        ],
      },
    },
    {
      bad: "Подсвеченные клетки ещё ждут своих отметок.",
      good: "Два столбца дают две звезды, и обе лежат в голубой и сиреневой областях. Но у этих двух областей ровно две звезды на двоих, значит, все они в столбцах 4 и 5. Остальные клетки этих областей пусты. Такой приём называется сговором контейнеров; он работает и для строк.",
      prompt: "Столбцы 4 и 5 целиком лежат в двух областях: голубой и сиреневой. Поставьте точки на клетки сиреневой области вне этих столбцов: строка 4 столбец 3, строка 5 столбцы 2 и 3.",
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

const LESSONS = new Map<string, Lesson>(
  Object.entries({
    akrosstih: AKROSSTIH,
    anagramma: ANAGRAMMA,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS,
    kotoryb: KOTORYB,
    krugozor: KRUGOZOR,
    "kuda-letim": KUDA_LETIM,
    "star-battle": STAR_BATTLE,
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

const STARS_NOTE_EN = "Each click cycles through: empty, star, dot. Right mouse button or long press: dot. In the tutorial the boards are small, with 1 star each. In the puzzles there are 2 stars in every row, column and region; the tricks are the same.";

const STAR_BATTLE_EN: Lesson = {
  steps: [
    {
      bad: "The highlighted cells still need their marks.",
      good: "Stars do not touch each other, even diagonally, so all 8 neighbors of a star are empty. A dot means: no star here.",
      prompt: "The green region is a single cell (row 4, column 2). A star must stand in it: click the cell until a star appears. Then put a dot on the cell right above the star (row 3, column 2).",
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
      bad: "The highlighted cells still need their marks.",
      good: "Each row, column and region has exactly one star. When it is found, the other cells of that line are empty. The reverse also holds: if the number of free cells equals the number of stars still needed, put stars in all of them.",
      prompt: "The star in row 4 and in column 2 is already there. Put dots on the remaining free cells of row 4 (column 4) and of column 2 (rows 1 and 2).",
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
      bad: "The highlighted cells still need their marks.",
      good: "Whichever cell of the yellow region the star picks, the cell in row 3, column 2 is its neighbor. So it is empty in any case. The same trick works for parts of a region that fit in a 2x2 square: such a square holds one star, and the cells of the square that do not belong to the region are empty.",
      prompt: "The yellow region fills the left column from row 2 to row 4, plus the cell to the right of the bottom one (row 4, column 2). The star will be in one of these four cells. Put a dot on the cell in row 3, column 2: it touches all four.",
      say: "A shared neighbor",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "____", "____"],
        regions: ["AAAB", "CABB", "CADB", "CCDB"],
        stars: 1,
        targets: [
          { col: 1, mark: "dot", row: 2 },
        ],
      },
    },
    {
      bad: "The highlighted cells still need their marks.",
      good: "The star of column 1 must stand in the pink region, and a region has one star. So the other cells of the pink region (outside column 1) are empty.",
      prompt: "The whole of column 1 lies in the pink region. Put a dot on the cell of the pink region outside this column: row 1, column 2.",
      say: "A line entirely inside a region",
      task: {
        kind: "stars",
        note: STARS_NOTE_EN,
        pre: ["____", "____", "____", "____"],
        regions: ["AABC", "ABBC", "ABDC", "ADDD"],
        stars: 1,
        targets: [
          { col: 1, mark: "dot", row: 0 },
        ],
      },
    },
    {
      bad: "The highlighted cells still need their marks.",
      good: "Two columns hold two stars, and both lie in the light blue and lilac regions. But these two regions have exactly two stars between them, so all of them are in columns 4 and 5. The other cells of these regions are empty. This trick works for rows too.",
      prompt: "Columns 4 and 5 lie entirely inside two regions: light blue and lilac. Put dots on the cells of the lilac region outside these columns: row 4 column 3, row 5 columns 2 and 3.",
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
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS_EN,
    "star-battle": STAR_BATTLE_EN,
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
