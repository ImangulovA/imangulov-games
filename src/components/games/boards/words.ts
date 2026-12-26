import { KAKURO_RULES, KAKURO_RULES_EN } from "@/lib/games/kakuro-lesson";
import type { Lang } from "@/lib/lang";
import type { CellKind } from "@/lib/games/battleships";
import type { ClueStatus } from "@/lib/games/akari";
import type { NurikabeMark } from "@/lib/games/nurikabe";
import type { StarMark } from "@/lib/games/star-battle";
import type { Side } from "@/lib/games/train-tracks";

/** Words both boards share. */
export interface BoardWords {
  lang: Lang;
  /** Name of a column, 1-based. */
  col: (n: number) => string;
  /** Name of a row, 1-based. */
  row: (n: number) => string;
  /** Name of the board. */
  field: (rows: number, cols: number) => string;
  /** One cell for screen readers. */
  cell: (row: number, col: number, content: string) => string;
  notLoaded: string;
  share: string;
  copied: string;
  manual: string;
  tools: string;
  undo: string;
  reset: string;
}

/** Words of «Рельсы-рельсы» / Train Tracks. */
export interface TracksWords extends BoardWords {
  rules: ReadonlyArray<string>;
  /** Said when a tap cannot be read as one move. */
  drag: string;
  sides: Readonly<Record<Side, string>>;
  /** Content of a cell with nothing in it. */
  empty: string;
  markedEmpty: string;
  rails: (sides: ReadonlyArray<string>) => string;
  /** Spoken when the day is solved. */
  solvedSay: string;
  solved: string;
  intro: string;
  railsTool: string;
  emptyTool: string;
}

/** Words of «Морской бой» / Battleships. */
export interface FleetWords extends BoardWords {
  rules: ReadonlyArray<string>;
  kinds: Readonly<Record<CellKind, string>>;
  givenHint: string;
  /** Added to the name of a given cell. */
  givenSuffix: string;
  solved: string;
  intro: string;
  fleet: string;
  shipOf: (size: number, done: boolean) => string;
  shipTool: string;
  waterTool: string;
}

/** Words of Troix. */
export interface TroixWords extends BoardWords {
  rules: ReadonlyArray<string>;
  /** Content of an empty cell. */
  empty: string;
  /** Added to the name of a given cell. */
  givenSuffix: string;
  /** Added to the name of a cell that breaks a rule. */
  badSuffix: string;
  givenHint: string;
  solved: string;
  intro: string;
}

/** Words of Akari. */
export interface AkariWords extends BoardWords {
  rules: ReadonlyArray<string>;
  intro: string;
  solved: string;
  /** Content of a white cell. */
  white: { bulb: string; dot: string; empty: string; lit: string; conflict: string };
  /** Content of a black cell, with its number and how it stands. */
  black: (clue: number | null, status: ClueStatus | null) => string;
}

/** Words of «Нурикаби» / Nurikabe. */
export interface NurikabeWords extends BoardWords {
  rules: ReadonlyArray<string>;
  kinds: Readonly<Record<NurikabeMark, string>>;
  /** Content of a cell with a number. */
  clue: (n: number) => string;
  /** Added to the name of a cell that breaks a rule. */
  conflictSuffix: string;
  givenHint: string;
  solved: string;
  intro: string;
  /** Finished islands out of all. */
  islands: (done: number, total: number) => string;
}

/** Words of «Звёздная битва» / Star Battle. */
export interface StarWords extends BoardWords {
  rules: ReadonlyArray<string>;
  marks: Readonly<Record<StarMark, string>>;
  /** Added to the name of a cell in conflict. */
  badSuffix: string;
  intro: string;
  /** How to mark cells, under the board. */
  hint: string;
  solved: string;
}

/** Words of «Какуро» / Kakuro. */
export interface KakuroWords extends BoardWords {
  rules: ReadonlyArray<string>;
  intro: string;
  solved: string;
  /** Spoken when the day is solved. */
  solvedSay: string;
  /** Name of the digit pad. */
  pad: string;
  erase: string;
  pencil: string;
  /** Content of an empty cell. */
  empty: string;
  /** Content of a cell with pencil marks. */
  marks: (digits: string) => string;
  /** Added to a cell that repeats a digit or misses a sum. */
  conflict: string;
  /** Added to a printed digit of the lesson. */
  given: string;
  /** A clue cell: sums of the run to the right and the run down, null when there is none. */
  clue: (right: number | null, down: number | null) => string;
  /** A plain black cell. */
  black: string;
  /** Button that shows why the highlighted digit goes there. */
  hint: string;
  /** Put before the reason when the hint is shown. */
  hintSay: string;
  /** Put before the reason of a right digit. */
  correct: string;
  /** Said to a wrong digit when the target has no question of its own. */
  wrongDigit: string;
  /** Added when a lesson step is done. */
  stepDone: string;
  /** Said when a lesson step opens and the first target has no question of its own. */
  ask: string;
}

const RU_BOARD: BoardWords = {
  cell: (row, col, content) => `Строка ${String(row)}, столбец ${String(col)}: ${content}`,
  col: (n) => `Столбец ${String(n)}`,
  copied: "Скопировано!",
  field: (rows, cols) => `Поле ${String(rows)} на ${String(cols)}`,
  lang: "ru",
  manual: "Скопируйте результат вручную:",
  notLoaded: "День не загрузился.",
  reset: "Сбросить",
  row: (n) => `Строка ${String(n)}`,
  share: "Поделиться",
  tools: "Инструменты",
  undo: "Отменить",
};

const EN_BOARD: BoardWords = {
  cell: (row, col, content) => `Row ${String(row)}, column ${String(col)}: ${content}`,
  col: (n) => `Column ${String(n)}`,
  copied: "Copied!",
  field: (rows, cols) => `Board ${String(rows)} by ${String(cols)}`,
  lang: "en",
  manual: "Copy the result by hand:",
  notLoaded: "The day did not load.",
  reset: "Reset",
  row: (n) => `Row ${String(n)}`,
  share: "Share",
  tools: "Tool",
  undo: "Undo",
};

const RU_TRACKS: TracksWords = {
  ...RU_BOARD,
  drag: "Рельсы прокладываются движением от клетки к соседней клетке.",
  empty: "пусто",
  emptyTool: "Пусто",
  intro: "Одна дорога между двумя входами. Числа — сколько клеток с рельсами в столбце и строке.",
  markedEmpty: "отмечено пустым",
  rails: (sides) => `рельсы ${sides.join(" и ")}`,
  railsTool: "Рельсы",
  rules: [
    "Соедините два входа на краю поля одной непрерывной железной дорогой.",
    "Числа сверху и справа показывают, сколько клеток с рельсами в столбце и в строке.",
    "Дорога не разветвляется и не пересекает сама себя.",
    "Мышью или пальцем: ведите от клетки к соседней, чтобы проложить рельсы; повторное движение стирает.",
    "Касание клетки рядом с концом дороги продлевает дорогу в эту клетку.",
    "С клавиатуры: стрелки переходят по клеткам, Shift и стрелка прокладывают или стирают рельсы, клавиша X ставит отметку «пусто».",
  ],
  sides: { E: "вправо", N: "вверх", S: "вниз", W: "влево" },
  solved: "Решено! Дорога построена",
  solvedSay: "🚂 Решено.",
};

const EN_TRACKS: TracksWords = {
  ...EN_BOARD,
  drag: "Rails are laid by moving from a cell to a neighbouring cell.",
  empty: "empty",
  emptyTool: "Empty",
  intro:
    "One line between the two entrances. The numbers count the track pieces in each column and row.",
  markedEmpty: "marked empty",
  rails: (sides) => `rails ${sides.join(" and ")}`,
  railsTool: "Rails",
  rules: [
    "Connect the two entrances on the edge of the board with a single rail line.",
    "The numbers on the top and on the right count how many track pieces are in each column and row.",
    "The line can't fork or cross itself.",
    "With a mouse or a finger: move from a cell to a neighbouring one to lay rails; moving again erases them.",
    "Tapping a cell next to the end of the line extends the line into it.",
    "With a keyboard: arrows move between cells, Shift and an arrow lay or erase rails, X marks a cell empty.",
  ],
  sides: { E: "right", N: "up", S: "down", W: "left" },
  solved: "Solved! The line is built",
  solvedSay: "🚂 Solved.",
};

const RU_FLEET: FleetWords = {
  ...RU_BOARD,
  fleet: "Флот",
  givenHint: "Это подсказка, её не изменить.",
  givenSuffix: ", подсказка, её не изменить",
  intro: "Числа — сколько клеток с кораблями в столбце и строке.",
  kinds: { empty: "не отмечено", ship: "корабль", water: "вода" },
  rules: [
    "На поле спрятан флот. Корабли прямые и не касаются друг друга, даже углами.",
    "Числа сверху и справа показывают, сколько клеток с кораблями в столбце и в строке.",
    "Левая кнопка мыши меняет отметку по кругу: корабль, вода, пусто; протяжка левой кнопкой рисует корабли.",
    "Правая кнопка мыши ставит или снимает воду, протяжкой тоже.",
    "На телефоне выберите «Корабль» или «Вода» и ведите пальцем; долгое нажатие ставит воду.",
    "Когда в строке или столбце найдены все корабли, остальные клетки сами заполняются водой.",
    "Под полем — состав флота: корабль отмечается, когда он со всех сторон окружён водой.",
    "С клавиатуры: стрелки переходят по клеткам, пробел или Enter меняют отметку.",
  ],
  shipOf: (size, done) => `Корабль из ${String(size)} клеток: ${done ? "найден" : "не найден"}`,
  shipTool: "Корабль",
  solved: "⚓ Решено",
  waterTool: "Вода",
};

const EN_FLEET: FleetWords = {
  ...EN_BOARD,
  fleet: "Fleet",
  givenHint: "This is a given cell; it can't be changed.",
  givenSuffix: ", given, can't be changed",
  intro: "The numbers count the ship cells in each column and row.",
  kinds: { empty: "not marked", ship: "ship", water: "water" },
  rules: [
    "A fleet is hidden on the board. Ships are straight and never touch each other, not even at the corners.",
    "The numbers on the top and on the right count how many ship cells are in each column and row.",
    "Left click cycles the mark: ship, water, empty; dragging with the left button draws ships.",
    "Right click sets or clears water, by dragging too.",
    "On a phone, pick Ship or Water and drag; a long press sets water.",
    "Once all ships of a row or column are found, its other cells fill with water by themselves.",
    "Below the board is the fleet: a ship is ticked once water surrounds it on every side.",
    "With a keyboard: arrows move between cells, Space or Enter change the mark.",
  ],
  shipOf: (size, done) => `Ship of ${String(size)}: ${done ? "found" : "not found"}`,
  shipTool: "Ship",
  solved: "⚓ Solved",
  waterTool: "Water",
};

const RU_TROIX: TroixWords = {
  ...RU_BOARD,
  badSuffix: ", нарушение",
  empty: "пусто",
  givenHint: "Это готовый символ, его не изменить.",
  givenSuffix: ", готовый символ",
  intro: "Касание клетки листает X, O, I, пусто; если задержать палец, над ним появится выбор. Красным подсвечены нарушения.",
  rules: [
    "Поле 6 на 6 или 9 на 9. В каждую клетку нужно поставить один из трёх символов: X, O или I.",
    "Нельзя ставить три одинаковых символа подряд, ни по горизонтали, ни по вертикали.",
    "В каждой строке и в каждом столбце всех символов поровну: на поле 6 на 6 по 2 каждого, на поле 9 на 9 по 3.",
    "Одинаковые строки допустимы. У каждой головоломки ровно одно решение, угадывать не нужно.",
    "Клик или касание листает X, O, I, пусто. Если задержать палец на клетке, над ней появятся X, O и I: ведите палец к нужному символу и отпустите; отпустите на самой клетке, и ничего не изменится. Правый клик листает назад. Клетки с готовыми символами менять нельзя.",
    "С клавиатуры: стрелки переходят по клеткам, пробел или Enter листают символ, клавиши X, O, I ставят его, Backspace стирает.",
  ],
  solved: "Готово! Головоломка решена.",
};

const EN_TROIX: TroixWords = {
  ...EN_BOARD,
  badSuffix: ", breaks a rule",
  empty: "empty",
  givenHint: "This symbol is given; it can't be changed.",
  givenSuffix: ", given",
  intro: "Tap a cell to cycle X, O, I, empty; hold it to pick a symbol. Violations are highlighted in red.",
  rules: [
    "The board is 6 by 6 or 9 by 9. Every cell gets one of three symbols: X, O or I.",
    "Never put three identical symbols in a row, horizontally or vertically.",
    "Every row and every column has the same number of each symbol: 2 of each on a 6 by 6 board, 3 of each on a 9 by 9 board.",
    "Identical rows are allowed. Every puzzle has exactly one solution, so you never need to guess.",
    "Click or tap a cell to cycle X, O, I, empty. Hold a cell and X, O and I appear above it: slide to one and let go; let go on the cell itself to change nothing. Right click cycles backwards. Cells with given symbols cannot be changed.",
    "With a keyboard: arrows move between cells, Space or Enter cycle the symbol, the X, O and I keys set it, Backspace clears it.",
  ],
  solved: "Done! The puzzle is solved.",
};

/**
 * Words of Troix in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function troixWords(lang: Lang): TroixWords {
  return lang === "en" ? EN_TROIX : RU_TROIX;
}

const RU_NURIKABE: NurikabeWords = {
  ...RU_BOARD,
  clue: (n) => `число ${String(n)}`,
  conflictSuffix: ", нарушает правила",
  givenHint: "Клетка с числом всегда белая, её не изменить.",
  intro: "Нажатие: стена, точка, пусто. Проведите пальцем по клеткам, чтобы нарисовать стену. Долгое нажатие или правая кнопка ставит точку.",
  islands: (done, total) => `Готово островов: ${String(done)} из ${String(total)}`,
  kinds: { black: "стена", dot: "точка, белая клетка", empty: "пусто" },
  rules: [
    "Часть клеток нужно закрасить в чёрный цвет, остальные остаются белыми.",
    "Белые клетки образуют острова. В каждом острове ровно одно число, и размер острова равен этому числу.",
    "Все чёрные клетки образуют одну связную стену. Соседи считаются только по стороне, по диагонали стена не соединяется.",
    "Чёрных квадратов 2x2 быть не должно.",
    "Острова могут касаться друг друга только углами.",
    "Нажатие на клетку делает её чёрной, второе ставит точку (белая клетка), третье очищает. Правая кнопка мыши или долгое нажатие ставит точку сразу.",
    "Проведите пальцем или мышью по клеткам, и за ним протянется стена. Если начать со стены, протяжка её стирает.",
    "Клетки, которые нарушают правила, обведены красным.",
    "С клавиатуры: стрелки переходят по клеткам, пробел или Enter меняют отметку, клавиша «.» ставит точку.",
  ],
  solved: "🏝️ Решено",
};

const EN_NURIKABE: NurikabeWords = {
  ...EN_BOARD,
  clue: (n) => `number ${String(n)}`,
  conflictSuffix: ", breaks a rule",
  givenHint: "A cell with a number is always white; it can't be changed.",
  intro: "Tap: wall, dot, empty. Drag across cells to draw a wall. A long press or right click puts a dot.",
  islands: (done, total) => `Islands done: ${String(done)} of ${String(total)}`,
  kinds: { black: "wall", dot: "dot, white cell", empty: "empty" },
  rules: [
    "Some cells must be painted black; the rest stay white.",
    "White cells form islands. Each island has exactly one number, and its size equals that number.",
    "All black cells form one connected wall. Cells count as neighbors only by a side; the wall does not connect diagonally.",
    "There must be no black 2x2 squares.",
    "Islands may touch each other only at corners.",
    "Tap a cell to make it black, tap again to make it a dot (white), tap again to clear it. Right click or a long press puts a dot right away.",
    "Drag a finger or the mouse across cells to draw a wall behind it. Starting on a wall erases instead.",
    "Cells that break a rule are framed in red.",
    "With a keyboard: arrows move between cells, Space or Enter change the mark, the . key puts a dot.",
  ],
  solved: "🏝️ Solved",
};

/**
 * Words of Nurikabe in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function nurikabeWords(lang: Lang): NurikabeWords {
  return lang === "en" ? EN_NURIKABE : RU_NURIKABE;
}

// Texts of the prototype (logic-puzzles/star-battle/index.html: t-list-intro, t-play-hint), with the tap order
// written as the prototype's code cycles it (`cycle`: nothing, star, dot).
const RU_STARS: StarWords = {
  ...RU_BOARD,
  badSuffix: ", конфликт",
  hint: "Нажатие по кругу: пусто, звезда, точка. Правая кнопка или долгое нажатие: точка. Красным подсвечены конфликты.",
  intro: "Расставьте звёзды: в каждой строке, столбце и области по 2 звезды, и никакие две не касаются, даже по диагонали.",
  marks: { dot: "точка", empty: "пусто", star: "звезда" },
  rules: [
    "Расставьте звёзды: в каждой строке, столбце и области по 2 звезды.",
    "Никакие две звезды не касаются, даже по диагонали.",
    "Нажатие меняет клетку по кругу: пусто, звезда, точка. Точка значит «здесь звезды нет».",
    "Правая кнопка мыши или долгое нажатие ставит или снимает точку.",
    "Красным подсвечены конфликты: звёзды касаются или в ряду или области их больше двух.",
    "С клавиатуры: стрелки переходят по клеткам, пробел или Enter меняют отметку, X ставит точку.",
  ],
  solved: "⭐ Решено! Все звёзды на местах.",
};

const EN_STARS: StarWords = {
  ...EN_BOARD,
  badSuffix: ", conflict",
  hint: "Each click cycles through: empty, star, dot. Right button or long press: dot. Conflicts are highlighted in red.",
  intro: "Place the stars: 2 in every row, column and region, and no two touch, even diagonally.",
  marks: { dot: "dot", empty: "empty", star: "star" },
  rules: [
    "Place the stars: 2 in every row, column and region.",
    "No two stars touch, not even diagonally.",
    "A click cycles the cell through: empty, star, dot. A dot means no star here.",
    "Right click or a long press sets or clears a dot.",
    "Conflicts are highlighted in red: stars that touch, or more than two in a line or region.",
    "With a keyboard: arrows move between cells, Space or Enter change the mark, X sets a dot.",
  ],
  solved: "⭐ Solved! All stars are in place.",
};

const RU_KAKURO: KakuroWords = {
  ...RU_BOARD,
  ask: "Впишите цифру в подсвеченную клетку.",
  black: "чёрная клетка",
  clue: (right, down) =>
    [
      right === null ? "" : `сумма вправо ${String(right)}`,
      down === null ? "" : `сумма вниз ${String(down)}`,
    ]
      .filter((part) => part !== "")
      .join(", "),
  conflict: ", ошибка: повтор или неверная сумма",
  correct: "Верно:",
  empty: "пусто",
  erase: "Стереть",
  given: ", дано",
  hint: "Подсказка",
  hintSay: "Подсказка:",
  intro: "Вписывайте цифры 1-9 так, чтобы каждое слово давало свою сумму без повторов.",
  marks: (digits) => `пометки ${digits.split("").join(", ")}`,
  pad: "Цифры",
  pencil: "Карандаш",
  rules: [
    ...KAKURO_RULES,
    "Выберите белую клетку и нажмите цифру. «Карандаш» ставит и снимает пометки вместо цифры, «Стереть» очищает клетку.",
    "С клавиатуры: цифры 1-9 вписывают, Backspace, Delete или 0 стирают, P (или З) включает карандаш, стрелки переходят по белым клеткам.",
  ],
  solved: "Решено! Все суммы сходятся, повторов нет.",
  solvedSay: "🔢 Решено.",
  stepDone: "Шаг пройден.",
  wrongDigit: "Не подходит. Подумайте ещё или нажмите «?», подсказку.",
};

const EN_KAKURO: KakuroWords = {
  ...EN_BOARD,
  ask: "Enter a digit in the highlighted cell.",
  black: "black cell",
  clue: (right, down) =>
    [
      right === null ? "" : `sum right ${String(right)}`,
      down === null ? "" : `sum down ${String(down)}`,
    ]
      .filter((part) => part !== "")
      .join(", "),
  conflict: ", error: a repeat or a wrong sum",
  correct: "Correct:",
  empty: "empty",
  erase: "Erase",
  given: ", given",
  hint: "Hint",
  hintSay: "Hint:",
  intro: "Enter digits 1-9 so that every run adds up to its sum, with no repeats.",
  marks: (digits) => `notes ${digits.split("").join(", ")}`,
  pad: "Digits",
  pencil: "Pencil",
  rules: [
    ...KAKURO_RULES_EN,
    "Pick a white cell and press a digit. Pencil sets and clears notes instead of a digit, Erase clears the cell.",
    "With a keyboard: digits 1-9 enter, Backspace, Delete or 0 erase, P turns the pencil on and off, arrows move between white cells.",
  ],
  solved: "Solved! All sums match, no repeats.",
  solvedSay: "🔢 Solved.",
  stepDone: "Step complete.",
  wrongDigit: 'That does not fit. Think again or press "?" for a hint.',
};

/**
 * Words of Kakuro in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function kakuroWords(lang: Lang): KakuroWords {
  return lang === "en" ? EN_KAKURO : RU_KAKURO;
}

/**
 * Words of Train Tracks in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function tracksWords(lang: Lang): TracksWords {
  return lang === "en" ? EN_TRACKS : RU_TRACKS;
}

/**
 * Words of Battleships in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function fleetWords(lang: Lang): FleetWords {
  return lang === "en" ? EN_FLEET : RU_FLEET;
}

const RU_CLUE: Readonly<Record<ClueStatus, string>> = {
  bad: "так не сойдётся",
  full: "набрано",
  open: "не набрано",
};

const EN_CLUE: Readonly<Record<ClueStatus, string>> = {
  bad: "can't work out",
  full: "reached",
  open: "not reached yet",
};

const RU_AKARI: AkariWords = {
  ...RU_BOARD,
  black: (clue, status) =>
    clue === null
      ? "чёрная клетка"
      : `чёрная клетка, число ${String(clue)}${status === null ? "" : `, ${RU_CLUE[status]}`}`,
  intro: "Осветите все белые клетки, не освещая лампочку другой лампочкой, и сведите числа.",
  rules: [
    "Ставьте лампочки в белые клетки.",
    "Лампочка освещает свою клетку, а также строку и колонку до чёрной клетки или края поля.",
    "Освещена должна быть каждая белая клетка.",
    "Две лампочки не должны освещать друг друга.",
    "Число в чёрной клетке: сколько лампочек стоит в четырёх соседних клетках. Чёрная клетка без числа лампочек не требует и не запрещает.",
    "Клик по клетке: лампочка, ещё клик: точка («тут лампочки нет»), ещё клик: очистить. Правая кнопка мыши: точка. Когда число набрано, точки вокруг него игра ставит сама.",
    "С клавиатуры: стрелки переходят по белым клеткам, пробел или Enter меняют отметку, клавиша X ставит или снимает точку.",
  ],
  solved: "Готово! Все клетки освещены, числа сошлись.",
  white: {
    bulb: "лампочка",
    conflict: "её освещает другая лампочка",
    dot: "точка",
    empty: "пусто",
    lit: "освещено",
  },
};

const EN_AKARI: AkariWords = {
  ...EN_BOARD,
  black: (clue, status) =>
    clue === null
      ? "black cell"
      : `black cell, number ${String(clue)}${status === null ? "" : `, ${EN_CLUE[status]}`}`,
  intro: "Light every white cell, never let one bulb light another, and match the numbers.",
  rules: [
    "Place bulbs in white cells.",
    "A bulb lights its own cell, plus its row and column up to a black cell or the edge of the board.",
    "Every white cell must be lit.",
    "Two bulbs must not light each other.",
    "A number in a black cell: how many bulbs stand in the four neighboring cells. A black cell without a number neither requires nor forbids bulbs.",
    "Click a cell: bulb; click again: dot (“no bulb here”); again: clear. Right mouse button: dot. When a number is reached, the game puts the dots around it by itself.",
    "With a keyboard: arrows move between white cells, Space or Enter change the mark, X sets or clears a dot.",
  ],
  solved: "Done! Every cell is lit and the numbers match.",
  white: {
    bulb: "bulb",
    conflict: "lit by another bulb",
    dot: "dot",
    empty: "empty",
    lit: "lit",
  },
};

/**
 * Words of Akari in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function akariWords(lang: Lang): AkariWords {
  return lang === "en" ? EN_AKARI : RU_AKARI;
}

/**
 * Words of Star Battle in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function starWords(lang: Lang): StarWords {
  return lang === "en" ? EN_STARS : RU_STARS;
}
