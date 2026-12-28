import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import { gameDayQuery } from "@/lib/games/day-data";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import {
  cellOf,
  cycleTroixCell,
  isGiven,
  newTroixState,
  setTroixCell,
  troixConflicts,
  troixDaySchema,
  troixKey,
  troixStateFor,
  troixStateSchema,
} from "@/lib/games/troix";
import type { TroixCell, TroixDay, TroixState } from "@/lib/games/troix";
import { useGameLang } from "@/hooks/use-lang";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { troixLegacyResult } from "@/lib/legacy/troix";
import { helpOf, helpPenaltyMs, NO_HINTS_EMOJI, tookHints } from "@/lib/games/board-help";
import { troixHints } from "@/lib/games/board-hints";
import { troixCard } from "@/lib/share-image/boards";

import { hintClass, hintLabel, HintBar, HintPick, useHintedBoard } from "./BoardHelp";
import type { CellHints } from "./BoardHelp";
import { TroixGlyph } from "./TroixGlyph";
import { hoverAt, openPick, PICK_MARKS, TroixPicker } from "./TroixPicker";
import type { Pick } from "./TroixPicker";
import { troixWords } from "./words";
import type { TroixWords } from "./words";

const GAME = hubGame("troix");
/** How long a finger rests on a cell before X, O and I show above it. */
const LONG_PRESS_MS = 350;
const BUZZ_MS = 15;
const HINT_MS = 2500;

interface Press {
  row: number;
  col: number;
  /** Whether the press became a long one (the picker opened, or a given cell was nudged): letting go does not cycle. */
  used: boolean;
}

/**
 * Shakes a given cell a little so a tap on it gets an answer; still for reduced motion.
 *
 * @param element - The tapped cell, if it is on the page.
 */
function nudge(element: HTMLElement | null): void {
  if (element === null || globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  element.animate(
    [{ translate: "0" }, { translate: "-3px" }, { translate: "3px" }, { translate: "0" }],
    { duration: 300, easing: "ease-out" },
  );
}

function arrow(key: string): readonly [number, number] | null {
  switch (key) {
    case "ArrowDown": {
      return [1, 0];
    }
    case "ArrowUp": {
      return [-1, 0];
    }
    case "ArrowLeft": {
      return [0, -1];
    }
    case "ArrowRight": {
      return [0, 1];
    }
    default: {
      return null;
    }
  }
}

/**
 * Reads a symbol key: Latin X, O, I, and the same keys of the Russian layout (Ч, Щ, Ш); Backspace and Delete clear.
 *
 * @param key - `KeyboardEvent.key`.
 * @returns The content to put, or null for another key.
 */
function typedMark(key: string): TroixCell | null {
  const typed = key.toLowerCase();
  if (typed === "x" || typed === "ч") {
    return "X";
  }
  if (typed === "o" || typed === "щ" || typed === "0") {
    return "O";
  }
  if (typed === "i" || typed === "ш") {
    return "I";
  }
  return key === "Backspace" || key === "Delete" ? "." : null;
}

function cellAt(x: number, y: number): readonly [number, number] | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-row]") ?? null;
  if (element === null) {
    return null;
  }
  return [Number(element.dataset["row"]), Number(element.dataset["col"])];
}

function Board(props: {
  words: TroixWords;
  day: TroixDay;
  state: TroixState;
  onChange: (change: (current: TroixState) => TroixState) => void;
  onGivenTap: () => void;
  /** Cells a check found wrong and cells opened by a hint. */
  hints: CellHints;
}): ReactElement {
  const { words, day, state, onChange, onGivenTap, hints } = props;
  const grid = useRef<HTMLDivElement>(null);
  const press = useRef<Press | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  // Pointer handlers read the open picker between renders, so it lives in a ref as well as in state.
  const pickRef = useRef<Pick | null>(null);
  const bad = troixConflicts(state.grid);
  const size = day.grid.length;
  const cols = day.grid[0]?.length ?? 0;

  const cellElement = (row: number, col: number): HTMLElement | null =>
    grid.current?.querySelector<HTMLElement>(`[data-row="${String(row)}"][data-col="${String(col)}"]`) ?? null;

  const givenTap = (row: number, col: number): boolean => {
    if (!isGiven(day, row, col)) {
      return false;
    }
    nudge(cellElement(row, col));
    onGivenTap();
    return true;
  };

  const stopTimer = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const putPick = (next: Pick | null): void => {
    pickRef.current = next;
    setPick(next);
  };

  const cycle = (row: number, col: number, backwards: boolean): void => {
    if (!state.done && !givenTap(row, col)) {
      onChange((current) => cycleTroixCell(current, day, [row, col], backwards));
    }
  };

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    const cell = cellAt(event.clientX, event.clientY);
    if (cell === null || state.done) {
      return;
    }
    const [row, col] = cell;
    if (event.button === 2) {
      press.current = null;
      cycle(row, col, true);
      return;
    }
    if (event.button !== 0) {
      return;
    }
    // Keeps the moves coming to the grid when a mouse slides up onto the picker, outside the grid.
    event.currentTarget.setPointerCapture(event.pointerId);
    const active: Press = { col, row, used: false };
    press.current = active;
    stopTimer();
    timer.current = setTimeout(() => {
      timer.current = null;
      if (press.current !== active) {
        return;
      }
      active.used = true;
      const element = cellElement(row, col);
      if (givenTap(row, col) || element === null) {
        return;
      }
      putPick(openPick(row, col, element.getBoundingClientRect(), cellOf(state.grid, row, col)));
      // Android buzzes; Safari on iPhone has no vibration, the picker alone shows the press took.
      if ("vibrate" in navigator) {
        navigator.vibrate(BUZZ_MS);
      }
    }, LONG_PRESS_MS);
  };

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const open = pickRef.current;
    if (open !== null) {
      const hover = hoverAt(open, event.clientX, event.clientY);
      if (hover !== open.hover) {
        putPick({ ...open, hover });
      }
      return;
    }
    const active = press.current;
    const cell = cellAt(event.clientX, event.clientY);
    if (active !== null && (cell === null || cell[0] !== active.row || cell[1] !== active.col)) {
      stopTimer();
      press.current = null;
    }
  };

  const up = (event: PointerEvent<HTMLDivElement>): void => {
    stopTimer();
    const open = pickRef.current;
    if (open !== null) {
      press.current = null;
      putPick(null);
      // Where the finger leaves counts, in case no move came after the last slide; on the cell itself nothing changes.
      const hover = hoverAt(open, event.clientX, event.clientY);
      const mark = hover === null ? undefined : PICK_MARKS[hover];
      if (mark !== undefined && !state.done) {
        onChange((current) => setTroixCell(current, day, [open.row, open.col, mark]));
      }
      return;
    }
    const active = press.current;
    press.current = null;
    if (active !== null && !active.used) {
      cycle(active.row, active.col, false);
    }
  };

  useEffect(() => stopTimer, []);

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      cycle(row, col, event.shiftKey);
      return;
    }
    const mark = typedMark(event.key);
    if (mark !== null && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!state.done && !givenTap(row, col)) {
        onChange((current) => setTroixCell(current, day, [row, col, mark]));
      }
      return;
    }
    const shift = arrow(event.key);
    if (shift !== null) {
      event.preventDefault();
      cellElement(row + shift[0], col + shift[1])?.focus();
    }
  };

  return (
    <div className="kr-board kr-board--bare" style={cssVars({ "--kr-cols": String(cols) })}>
      <div
        ref={grid}
        className="kr-board__grid"
        role="group"
        aria-label={words.field(size, cols)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          stopTimer();
          press.current = null;
          putPick(null);
        }}
        onContextMenu={(event) => {
          event.preventDefault();
        }}
      >
        {Array.from({ length: size * cols }, (_, index) => {
          const row = Math.floor(index / cols);
          const col = index % cols;
          const id = troixKey(row, col);
          const mark = cellOf(state.grid, row, col);
          const given = isGiven(day, row, col);
          const wrong = bad.has(id);
          const content = `${mark === "." ? words.empty : mark}${given ? words.givenSuffix : ""}${wrong ? words.badSuffix : ""}`;
          return (
            <button
              key={id}
              type="button"
              className={cx(
                "kr-cell kr-cell--troix",
                given && "kr-cell--given",
                wrong && "kr-cell--bad",
                hintClass(hints, id),
              )}
              data-row={row}
              data-col={col}
              aria-label={words.cell(row + 1, col + 1, `${content}${hintLabel(hints, id)}`)}
              aria-disabled={given || state.done}
              onKeyDown={(event) => {
                key(event, row, col);
              }}
            >
              <TroixGlyph mark={mark} />
            </button>
          );
        })}
      </div>
      <TroixPicker pick={pick} />
    </div>
  );
}

/**
 * Troix of the day: fill the grid with X, O and I, equally many of each in every row and column, never three alike
 * in a row.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Troix(props: { requestedDay?: number }): ReactElement {
  const lang = useGameLang(GAME.id);
  const words = troixWords(lang);
  const game = localGame(GAME, lang);
  const store = useGameDay(GAME.id, GAME.anchor, troixStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("troix", store.day ?? 0, troixDaySchema),
    enabled: store.day !== null,
  });
  const [announcement, setAnnouncement] = useState("");
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const day = query.data;
  const state: TroixState | null = day === undefined ? null : troixStateFor(day, store.state);
  const rules = useMemo(() => (day === undefined ? null : troixHints(day)), [day]);
  const board = useHintedBoard<TroixState>({
    commit: (next) => {
      if (day === undefined) {
        return;
      }
      store.save(next, next.done ? "✓" : undefined, next.done ? troixLegacyResult(next, day) : undefined);
      // A logic puzzle says nothing about single moves: confetti and the glad mascot come only with the solved board.
      if (next.done) {
        setAnnouncement(words.solved);
        mascotReact(GAME.id, "win");
      }
    },
    dayIndex: store.day,
    lang,
    rules,
    state,
  });
  const change = (update: (current: TroixState) => TroixState): void => {
    board.change(update);
  };
  const help = state === null ? helpOf({ done: false }) : helpOf(state);

  useEffect(
    () => () => {
      if (hintTimer.current !== null) {
        clearTimeout(hintTimer.current);
      }
    },
    [],
  );

  const showGivenHint = (): void => {
    if (hintTimer.current !== null) {
      clearTimeout(hintTimer.current);
    }
    setHint(true);
    hintTimer.current = setTimeout(() => {
      hintTimer.current = null;
      setHint(false);
    }, HINT_MS);
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      {words.notLoaded}
    </p>
  );
  if (day !== undefined && state !== null && store.day !== null) {
    const size = `${String(day.size)}×${String(day.size)}`;
    const dayIndex = store.day;
    body = (
      <>
        {state.done ? (
          <p className="pb-status pb-status--lg pb-status--ok">
            <span className="pb-status__dot" aria-hidden="true" />
            {words.solved}
          </p>
        ) : (
          <p className="pb-body" aria-live="polite">
            {hint ? words.givenHint : words.intro}
          </p>
        )}
        <HintPick board={board}>
          <Board
            words={words}
            day={day}
            state={state}
            onChange={change}
            onGivenTap={showGivenHint}
            hints={board.cells}
          />
        </HintPick>
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: tookHints(help) ? "❌⭕✅" : `❌⭕✅${NO_HINTS_EMOJI}`,
                  day: dayIndex,
                  elapsedMs: elapsedMs + helpPenaltyMs(help),
                  leading,
                  topTenth,
                  link: `${LIVE_SITE}${GAME.path}`,
                  size,
                  tier: tierEmoji("troix", day.difficulty),
                })
              }
              label={words.share}
              copied={words.copied}
              manual={words.manual}
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) => troixCard({ day, dayIndex, elapsedMs: elapsedMs + helpPenaltyMs(help), lang, leading })}
              gameColor={GAME.color}
              lang={lang}
              onAnnounce={setAnnouncement}
            />
            <DayNav game={game} day={dayIndex} lang={lang} />
          </>
        ) : (
          <>
          <div className="kr-row" role="group" aria-label={words.tools}>
            <Button variant="ghost" disabled={!board.canUndo} onClick={board.undo}>
              {words.undo}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                change(() => newTroixState(day));
              }}
            >
              {words.reset}
            </Button>
          </div>
          <HintBar board={board} />
          </>
        )}
      </>
    );
  }

  return (
    <GameShell
      game={GAME}
      day={store.day}
      ready={store.ready && (day !== undefined || query.isError)}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      rules={
        <ol className="kr-rules pb-body">
          {words.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={state?.done === true ? "end" : "play"}
      announcement={announcement}
    >
      {body}
    </GameShell>
  );
}
