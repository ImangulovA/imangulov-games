import type { Lang } from "@/lib/lang";
import type { CellKind } from "@/lib/games/battleships";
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

/**
 * Words of Star Battle in a language.
 *
 * @param lang - Language of the game.
 * @returns The words.
 */
export function starWords(lang: Lang): StarWords {
  return lang === "en" ? EN_STARS : RU_STARS;
}
