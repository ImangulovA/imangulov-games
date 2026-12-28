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
import { useGameDay } from "@/hooks/use-game-day";
import { useGameLang } from "@/hooks/use-lang";
import { boardLegacyResult } from "@/lib/legacy/logic-boards";
import { helpOf, helpPenaltyMs, NO_HINTS_EMOJI, tookHints } from "@/lib/games/board-help";
import { nurikabeHints } from "@/lib/games/board-hints";
import { gameDayQuery } from "@/lib/games/day-data";
import { mascotReact } from "@/lib/games/mascot-store";
import {
  clueAt,
  cycleMark,
  EMPTY_NURIKABE,
  markOf,
  nurikabeDaySchema,
  nurikabeStateSchema,
  nurikabeView,
  setMark,
} from "@/lib/games/nurikabe";
import type { NurikabeDay, NurikabeMark, NurikabeState } from "@/lib/games/nurikabe";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { cellKey } from "@/lib/games/train-tracks";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { islandsCard } from "@/lib/share-image/boards";

import { hintClass, hintLabel, HintBar, HintPick, useHintedBoard } from "./BoardHelp";
import type { CellHints } from "./BoardHelp";
import { IslandMark } from "./IslandMark";
import { nurikabeWords } from "./words";
import type { NurikabeWords } from "./words";

const GAME = hubGame("nurikabe");
const HINT_MS = 2500;
/** How long a press must last to put a dot instead of cycling the mark. */
const LONG_PRESS_MS = 450;
/** Step in pixels between points checked along a move, well under a cell, so a fast swipe skips no cell. */
const SAMPLE_PX = 6;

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

function step(key: string): readonly [number, number] | null {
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

function countClues(day: Readonly<NurikabeDay>): number {
  return day.grid.join("").replaceAll(/[^1-9]/gu, "").length;
}

interface Stroke {
  /** The cell the press started on. */
  start: string;
  /** The last cell the pointer was over. */
  last: string;
  /** Where the pointer was at the last event, to fill the cells a fast move jumps over. */
  x: number;
  y: number;
  /** Whether the pointer has left the first cell, so the press paints instead of tapping. */
  moved: boolean;
  /** What the drag paints: a wall, or empty when it started on a wall; null until it leaves the first cell. */
  target: NurikabeMark | null;
  /** Whether the stroke has changed the board yet, so undo gets one step per stroke. */
  changed: boolean;
}

function cellAt(x: number, y: number): string | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-row]") ?? null;
  if (element === null) {
    return null;
  }
  return cellKey(Number(element.dataset["row"]), Number(element.dataset["col"]));
}

function Board(props: {
  words: NurikabeWords;
  day: NurikabeDay;
  state: NurikabeState;
  onChange: (change: (current: NurikabeState) => NurikabeState, snapshot: boolean) => boolean;
  onGivenTap: () => void;
  /** Cells a check found wrong and cells opened by a hint. */
  hints: CellHints;
}): ReactElement {
  const { words, day, state, onChange, onGivenTap, hints } = props;
  const grid = useRef<HTMLDivElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const view = nurikabeView(day, state);

  const elementOf = (key: string): HTMLElement | null => {
    const [row, col] = key.split(",");
    return (
      grid.current?.querySelector<HTMLElement>(`[data-row="${row ?? ""}"][data-col="${col ?? ""}"]`) ??
      null
    );
  };

  const given = (key: string): boolean => {
    const [row, col] = key.split(",").map(Number);
    if (row === undefined || col === undefined || clueAt(day, row, col) === null) {
      return false;
    }
    nudge(elementOf(key));
    onGivenTap();
    return true;
  };

  const stopTimer = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => stopTimer, []);

  // A drag paints every cell it crosses with one mark; cells with numbers are skipped by setMark.
  const paint = (active: Stroke, key: string, target: NurikabeMark): void => {
    const changed = onChange((current) => {
      if (target === "empty" && markOf(current, key) !== "black") {
        return current;
      }
      return setMark(current, day, key, target);
    }, !active.changed);
    active.changed ||= changed;
  };

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    const key = cellAt(event.clientX, event.clientY);
    if (key === null || state.done || (event.button !== 0 && event.button !== 2)) {
      return;
    }
    stopTimer();
    if (event.button === 2) {
      stroke.current = null;
      if (!given(key)) {
        onChange((current) => cycleMark(current, day, key, true), true);
      }
      return;
    }
    const active: Stroke = {
      changed: false,
      last: key,
      moved: false,
      start: key,
      target: null,
      x: event.clientX,
      y: event.clientY,
    };
    stroke.current = active;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (stroke.current === active && !active.moved) {
        stroke.current = null;
        if (!given(key)) {
          onChange((current) => cycleMark(current, day, key, true), true);
        }
      }
    }, LONG_PRESS_MS);
  };

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const active = stroke.current;
    if (active === null) {
      return;
    }
    const { clientX: x, clientY: y } = event;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - active.x, y - active.y) / SAMPLE_PX));
    for (let index = 1; index <= steps; index += 1) {
      const key = cellAt(active.x + ((x - active.x) * index) / steps, active.y + ((y - active.y) * index) / steps);
      if (key === null || key === active.last) {
        continue;
      }
      stopTimer();
      active.moved = true;
      if (active.target === null) {
        active.target = markOf(state, active.start) === "black" ? "empty" : "black";
        paint(active, active.start, active.target);
      }
      paint(active, key, active.target);
      active.last = key;
    }
    active.x = x;
    active.y = y;
  };

  const up = (): void => {
    stopTimer();
    const active = stroke.current;
    stroke.current = null;
    if (active === null || active.moved || given(active.start)) {
      return;
    }
    onChange((current) => cycleMark(current, day, active.start, false), true);
  };

  const keyDown = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    const key = cellKey(row, col);
    if (event.key === "Enter" || event.key === " " || event.key === ".") {
      event.preventDefault();
      if (!state.done && !given(key)) {
        onChange((current) => cycleMark(current, day, key, event.key === "."), true);
      }
      return;
    }
    const shift = step(event.key);
    if (shift !== null) {
      event.preventDefault();
      grid.current
        ?.querySelector<HTMLElement>(
          `[data-row="${String(row + shift[0])}"][data-col="${String(col + shift[1])}"]`,
        )
        ?.focus();
    }
  };

  return (
    <div
      ref={grid}
      className="kr-board__grid kr-islands"
      style={cssVars({ "--kr-cols": String(day.cols) })}
      role="group"
      aria-label={words.field(day.rows, day.cols)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        stopTimer();
        stroke.current = null;
      }}
      onContextMenu={(event) => {
        event.preventDefault();
      }}
    >
      {Array.from({ length: day.rows * day.cols }, (_, index) => {
        const row = Math.floor(index / day.cols);
        const col = index % day.cols;
        const id = cellKey(row, col);
        const clue = clueAt(day, row, col);
        const mark = markOf(state, id);
        const conflict = view.conflicts.has(id);
        const content = clue === null ? words.kinds[mark] : words.clue(clue);
        return (
          <button
            key={id}
            type="button"
            className={cx(
              "kr-cell",
              clue !== null && "kr-island--clue",
              clue === null && mark === "black" && "kr-island--black",
              conflict && "kr-island--conflict",
              hintClass(hints, id),
            )}
            data-row={row}
            data-col={col}
            aria-label={words.cell(
              row + 1,
              col + 1,
              `${content}${conflict ? words.conflictSuffix : ""}${hintLabel(hints, id)}`,
            )}
            aria-disabled={clue !== null || state.done}
            onKeyDown={(event) => {
              keyDown(event, row, col);
            }}
          >
            <IslandMark clue={clue} mark={mark} />
          </button>
        );
      })}
    </div>
  );
}

/**
 * Nurikabe of the day: paint one connected wall so that every number keeps an island of its size.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Nurikabe(props: { requestedDay?: number }): ReactElement {
  const lang = useGameLang(GAME.id);
  const words = nurikabeWords(lang);
  const game = localGame(GAME, lang);
  const store = useGameDay(GAME.id, GAME.anchor, nurikabeStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("nurikabe", store.day ?? 0, nurikabeDaySchema),
    enabled: store.day !== null,
  });
  const [announcement, setAnnouncement] = useState("");
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const day = query.data;
  const state = store.state ?? EMPTY_NURIKABE;
  const rules = useMemo(() => (day === undefined ? null : nurikabeHints(day)), [day]);
  // snapshot: false in `board.change` continues the step of the stroke that is being drawn, so undo takes a whole
  // stroke back.
  const board = useHintedBoard<NurikabeState>({
    commit: (next) => {
      if (day === undefined) {
        return;
      }
      store.save(next, next.done ? "✓" : undefined, next.done ? boardLegacyResult(day, helpOf(next)) : undefined);
      if (next.done) {
        setAnnouncement(words.solved);
        // A logic puzzle says nothing about single moves: confetti and the glad mascot come only with the solved board.
        mascotReact("nurikabe", "win");
      }
    },
    dayIndex: store.day,
    lang,
    rules,
    state: day === undefined ? null : state,
  });
  const { change } = board;
  const help = helpOf(state);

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
  if (day !== undefined && store.day !== null) {
    const size = `${String(day.rows)}×${String(day.cols)}`;
    const dayIndex = store.day;
    const islands = nurikabeView(day, state).islands;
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
        {state.done ? null : (
          <p className="pb-caption pb-muted">{words.islands(islands, countClues(day))}</p>
        )}
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: tookHints(help) ? "🏝️✅" : `🏝️✅${NO_HINTS_EMOJI}`,
                  day: dayIndex,
                  elapsedMs: elapsedMs + helpPenaltyMs(help),
                  leading,
                  topTenth,
                  link: `${LIVE_SITE}${GAME.path}`,
                  size,
                  tier: tierEmoji("nurikabe", day.difficulty),
                })
              }
              label={words.share}
              copied={words.copied}
              manual={words.manual}
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) => islandsCard({ day, dayIndex, elapsedMs: elapsedMs + helpPenaltyMs(help), lang, leading })}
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
                change(() => EMPTY_NURIKABE);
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
      phase={state.done ? "end" : "play"}
      announcement={announcement}
    >
      {body}
    </GameShell>
  );
}
