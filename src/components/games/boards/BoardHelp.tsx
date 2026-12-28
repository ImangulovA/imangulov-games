import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode, RefObject, SyntheticEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { formatPlayTime } from "@/lib/game/timer";
import {
  CHECK_PENALTY_S,
  helpOf,
  helpPenaltyMs,
  keepHelp,
  OPEN_PENALTY_S,
  sameState,
  tookHints,
  withCheck,
  withOpened,
} from "@/lib/games/board-help";
import type { BoardHelp, HelpRules, HelpState } from "@/lib/games/board-help";

const MAX_HISTORY = 200;
const MINUTE_S = 60;

/** What a grid needs to mark the cells of the hints: the ones a check found wrong and the opened ones. */
export interface CellHints {
  /** Cells the last check found wrong that still hold the same mark. */
  wrong: ReadonlySet<string>;
  /** Cells opened with a hint; they keep the answer and take no input. */
  opened: ReadonlySet<string>;
  /** Added to the spoken name of a wrong cell. */
  wrongLabel: string;
  /** Added to the spoken name of an opened cell. */
  openedLabel: string;
}

/**
 * The hint class of a cell, for `cx`.
 *
 * @param hints - The hints of the grid, if any.
 * @param key - The cell, `row,col`.
 * @returns The class, or false for a cell without one.
 */
export function hintClass(hints: Readonly<CellHints> | undefined, key: string): string | false {
  if (hints === undefined) {
    return false;
  }
  if (hints.opened.has(key)) {
    return "kr-help--opened";
  }
  return hints.wrong.has(key) && "kr-help--wrong";
}

/**
 * What to add to a cell's spoken name: «, ошибка» or «, открыта подсказкой».
 *
 * @param hints - The hints of the grid, if any.
 * @param key - The cell, `row,col`.
 * @returns The suffix, empty for a plain cell.
 */
export function hintLabel(hints: Readonly<CellHints> | undefined, key: string): string {
  if (hints === undefined) {
    return "";
  }
  if (hints.opened.has(key)) {
    return `, ${hints.openedLabel}`;
  }
  return hints.wrong.has(key) ? `, ${hints.wrongLabel}` : "";
}

/** The last thing a hint did, for the line under the buttons. */
type Notice =
  | { kind: "checked"; count: number }
  | { kind: "opened" }
  | { kind: "closed" }
  | { kind: "already" };

interface HintWords {
  check: string;
  open: string;
  cancel: string;
  group: string;
  pick: string;
  clean: string;
  wrong: (count: number) => string;
  opened: string;
  closed: string;
  already: string;
  penalty: (time: string) => string;
  wrongCell: string;
  openedCell: string;
}

const minutes = (seconds: number): string => String(seconds / MINUTE_S);

const WORDS: Readonly<Record<"ru" | "en", HintWords>> = {
  en: {
    already: "This cell is open already.",
    cancel: "Cancel",
    check: `Check · +${minutes(CHECK_PENALTY_S)} min`,
    clean: "No mistakes so far.",
    closed: "This cell cannot be opened: tap another one.",
    group: "Hints",
    open: `Open a cell · +${minutes(OPEN_PENALTY_S)} min`,
    opened: "Cell opened.",
    openedCell: "opened by a hint",
    penalty: (time) => `Hints add ${time} to your time.`,
    pick: "Tap the cell to open.",
    wrong: (count) => `Mistakes: ${String(count)}, outlined in red.`,
    wrongCell: "mistake",
  },
  ru: {
    already: "Эта клетка уже открыта.",
    cancel: "Отмена",
    check: `Проверить · +${minutes(CHECK_PENALTY_S)} мин`,
    clean: "Ошибок нет.",
    closed: "Эту клетку открыть нельзя: выберите другую.",
    group: "Подсказки",
    open: `Открыть клетку · +${minutes(OPEN_PENALTY_S)} мин`,
    opened: "Клетка открыта.",
    openedCell: "открыта подсказкой",
    penalty: (time) => `Подсказки добавят ${time} к времени.`,
    pick: "Нажмите на клетку, которую открыть.",
    wrong: (count) => `Ошибок: ${String(count)}, они обведены красным.`,
    wrongCell: "ошибка",
  },
};

/** Options of {@link useHintedBoard}. */
export interface HintedBoardOptions<State extends HelpState> {
  /** The board as saved, or null while the day loads. */
  state: State | null;
  /** The day's hint rules, or null while the day loads. */
  rules: HelpRules<State> | null;
  /** The day shown: history and highlights start over on another day. */
  dayIndex: number | null;
  /** The board's own last step after every change, such as Kakuro's solved check. */
  settle?: (state: State) => State;
  /** Saves a new board: the board's `store.save` with its result, and its win. */
  commit: (next: State) => void;
  lang: "ru" | "en";
}

/** A board with undo and hints, as {@link useHintedBoard} keeps it. */
export interface HintedBoard<State extends HelpState> {
  /** The board as of the last change, ahead of the next render. */
  latest: RefObject<State | null>;
  /**
   * Applies a move. Opened cells keep their answer and the hints taken stay.
   *
   * @param update - The move.
   * @param snapshot - Whether undo can take it back on its own; false continues the last step (a stroke being drawn).
   * @returns Whether the board changed.
   */
  change: (update: (current: State) => State, snapshot?: boolean) => boolean;
  undo: () => void;
  canUndo: boolean;
  check: () => void;
  picking: boolean;
  togglePick: () => void;
  /** Opens a cell while picking. */
  pick: (key: string) => void;
  cells: CellHints;
  notice: Notice | null;
  help: BoardHelp;
  words: HintWords;
}

/**
 * Undo, «Проверить» (+1 min: outlines the cells whose mark is not the answer's) and «Открыть клетку» (+3 min: the
 * player picks a cell and gets its answer) for a logic board. The hints live in the saved state (`help`), so a reload
 * keeps them and the solved day's result carries them to the table (`src/lib/legacy/logic-boards.ts`).
 *
 * @param options - The board, its rules and how to save it.
 * @returns The board's moves and hints.
 */
export function useHintedBoard<State extends HelpState>(options: HintedBoardOptions<State>): HintedBoard<State> {
  const { state, rules, dayIndex, settle, commit, lang } = options;
  const words = WORDS[lang];
  const [history, setHistory] = useState<Array<State>>([]);
  const [checked, setChecked] = useState<ReadonlyMap<string, string>>(new Map());
  const [picking, setPicking] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shownDay, setShownDay] = useState(dayIndex);
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

  if (shownDay !== dayIndex) {
    setShownDay(dayIndex);
    setHistory([]);
    setChecked(new Map());
    setPicking(false);
    setNotice(null);
  }

  const finish = (board: State): State => (settle === undefined ? board : settle(board));

  const change = (update: (current: State) => State, snapshot = true): boolean => {
    const current = latest.current;
    if (current === null || rules === null || current.done) {
      return false;
    }
    const moved = update(current);
    if (moved === current) {
      return false;
    }
    const next = finish(keepHelp(rules, moved.help ?? helpOf(current), moved));
    if (sameState(next, current)) {
      return false;
    }
    if (snapshot) {
      setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    }
    latest.current = next;
    commit(next);
    return true;
  };

  const undo = (): void => {
    const previous = history.at(-1);
    const current = latest.current;
    if (previous === undefined || current === null || rules === null || current.done) {
      return;
    }
    setHistory(history.slice(0, -1));
    const next = finish(keepHelp(rules, helpOf(current), previous));
    latest.current = next;
    commit(next);
  };

  const check = (): void => {
    const current = latest.current;
    if (current === null || rules === null || current.done) {
      return;
    }
    const wrong = rules.wrong(current);
    setChecked(new Map(wrong.map((key) => [key, rules.mark(current, key)])));
    setPicking(false);
    setNotice({ count: wrong.length, kind: "checked" });
    change((board) => ({ ...board, help: withCheck(helpOf(board)) }), false);
  };

  const pick = (key: string): void => {
    const current = latest.current;
    if (!picking || current === null || rules === null || current.done) {
      return;
    }
    const help = helpOf(current);
    if (help.opened.includes(key)) {
      setNotice({ kind: "already" });
      return;
    }
    const opened = rules.open(current, key);
    if (opened === null) {
      setNotice({ kind: "closed" });
      return;
    }
    setPicking(false);
    setNotice({ kind: "opened" });
    change(() => ({ ...opened, help: withOpened(help, key) }), false);
  };

  const help = state === null ? helpOf({ done: false }) : helpOf(state);
  const wrong = new Set<string>();
  if (state !== null && rules !== null) {
    for (const [key, mark] of checked) {
      if (rules.mark(state, key) === mark) {
        wrong.add(key);
      }
    }
  }

  return {
    canUndo: history.length > 0,
    cells: { opened: new Set(help.opened), openedLabel: words.openedCell, wrong, wrongLabel: words.wrongCell },
    change,
    check,
    help,
    latest,
    notice,
    pick,
    picking,
    togglePick: () => {
      setPicking((on) => !on);
      setNotice(null);
    },
    undo,
    words,
  };
}

function noticeText(words: Readonly<HintWords>, notice: Readonly<Notice>): string {
  if (notice.kind === "checked") {
    return notice.count === 0 ? words.clean : words.wrong(notice.count);
  }
  const texts: Readonly<Record<Exclude<Notice["kind"], "checked">, string>> = {
    already: words.already,
    closed: words.closed,
    opened: words.opened,
  };
  return texts[notice.kind];
}

/**
 * The hint buttons under a board and the line that says what the last hint did and what the hints cost so far.
 *
 * @param props - The board.
 * @returns The buttons and the line.
 */
export function HintBar<State extends HelpState>(props: { board: HintedBoard<State> }): ReactElement {
  const { board } = props;
  const { words } = board;
  const lines: Array<string> = [];
  if (board.picking) {
    lines.push(words.pick);
  } else if (board.notice !== null) {
    lines.push(noticeText(words, board.notice));
  }
  if (tookHints(board.help)) {
    lines.push(words.penalty(`+${formatPlayTime(helpPenaltyMs(board.help))}`));
  }
  return (
    <>
      <div className="kr-row" role="group" aria-label={words.group}>
        <Button variant="ghost" onClick={board.check}>
          {words.check}
        </Button>
        <Button variant="ghost" aria-pressed={board.picking} onClick={board.togglePick}>
          {board.picking ? words.cancel : words.open}
        </Button>
      </div>
      <p className="pb-body pb-muted kr-help__status" role="status">
        {lines.join(" ")}
      </p>
    </>
  );
}

/**
 * The cell under an element of the grid, as its key: `row,col` from `data-row` and `data-col`, or Kakuro's `data-key`.
 *
 * @param root - The wrapper of the grid.
 * @param element - The element tapped or focused.
 * @returns The key, or null outside a cell.
 */
function keyOf(root: Readonly<Element>, element: Element | null): string | null {
  const cell = element?.closest<HTMLElement>("[data-row][data-col], [data-key]") ?? null;
  if (cell === null || !root.contains(cell)) {
    return null;
  }
  const { row, col, key } = cell.dataset;
  return row !== undefined && col !== undefined ? `${row},${col}` : (key ?? null);
}

/**
 * Wraps a grid: while the player picks a cell to open, a tap or Enter on a cell opens it and the grid's own handlers
 * (taps, drags, long presses) never see the event.
 *
 * @param props - The board and the grid.
 * @returns The wrapped grid.
 */
export function HintPick<State extends HelpState>(props: {
  board: HintedBoard<State>;
  children: ReactNode;
}): ReactElement {
  const { board, children } = props;
  const swallow = (event: SyntheticEvent): void => {
    if (board.picking) {
      event.stopPropagation();
    }
  };
  const block = (event: SyntheticEvent): void => {
    if (board.picking) {
      event.stopPropagation();
      event.preventDefault();
    }
  };
  const onClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (!board.picking) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    const key = keyOf(event.currentTarget, document.elementFromPoint(event.clientX, event.clientY));
    if (key !== null) {
      board.pick(key);
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!board.picking || (event.key !== "Enter" && event.key !== " ")) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    const key = keyOf(event.currentTarget, document.activeElement);
    if (key !== null) {
      board.pick(key);
    }
  };
  return (
    <div
      className={board.picking ? "kr-help-pick kr-help-pick--on" : "kr-help-pick"}
      onPointerDownCapture={swallow}
      onPointerMoveCapture={swallow}
      onPointerUpCapture={swallow}
      onMouseDownCapture={swallow}
      onTouchStartCapture={swallow}
      onContextMenuCapture={block}
      onClickCapture={onClick}
      onKeyDownCapture={onKeyDown}
    >
      {children}
    </div>
  );
}
