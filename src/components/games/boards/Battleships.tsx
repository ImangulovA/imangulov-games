import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode } from "react";

import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import {
  cycleCell,
  fleetDaySchema,
  FULL_SCORE,
  fleetStateSchema,
  fleetTray,
  fleetView,
  markCell,
  playerMark,
} from "@/lib/games/battleships";
import type { CellKind, FleetDay, FleetState } from "@/lib/games/battleships";
import { gameDayQuery } from "@/lib/games/day-data";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { cellKey } from "@/lib/games/train-tracks";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";
import { battleshipsLegacyResult } from "@/lib/legacy/battleships";
import { fleetCard } from "@/lib/share-image/boards";

import { ClueNumber } from "./ClueNumber";

const GAME = hubGame("battleships");
const EMPTY: FleetState = { done: false, ship: [], water: [] };
const KIND_WORDS: Record<CellKind, string> = {
  empty: "не отмечено",
  ship: "корабль",
  water: "вода",
};
const MAX_HISTORY = 200;
const RULES = [
  "На поле спрятан флот. Корабли прямые и не касаются друг друга, даже углами.",
  "Числа сверху и справа показывают, сколько клеток с кораблями в столбце и в строке.",
  "Левая кнопка мыши меняет отметку по кругу: корабль, вода, пусто; протяжка левой кнопкой рисует корабли.",
  "Правая кнопка мыши ставит или снимает воду, протяжкой тоже.",
  "На телефоне выберите «Корабль» или «Вода» и ведите пальцем; долгое нажатие ставит воду.",
  "Когда в строке или столбце найдены все корабли, остальные клетки сами заполняются водой.",
  "Под полем — состав флота: корабль отмечается, когда он со всех сторон окружён водой.",
  "С клавиатуры: стрелки переходят по клеткам, пробел или Enter меняют отметку.",
];
const LONG_PRESS_MS = 450;
const GIVEN_HINT = "Это подсказка, её не изменить.";
const HINT_MS = 2500;

type Tool = "ship" | "water";

interface Stroke {
  /** The tool the stroke started with: right button always means water. */
  tool: Tool;
  /** What the stroke paints; null until a ship stroke leaves its first cell. */
  target: CellKind | null;
  /** The cell the stroke started on. */
  start: string;
  /** The last cell the pointer was over. */
  last: string;
  /** Whether the pointer has left the first cell. */
  moved: boolean;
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

function Board(props: {
  day: FleetDay;
  state: FleetState;
  tool: Tool;
  onChange: (change: (current: FleetState) => FleetState, snapshot: boolean) => void;
  onGivenTap: () => void;
}): ReactElement {
  const { day, state, tool, onChange, onGivenTap } = props;
  const grid = useRef<HTMLDivElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const view = fleetView(day, state);

  const givenTap = (cell: string): boolean => {
    if (!view.locked.has(cell)) {
      return false;
    }
    const [row, col] = cell.split(",");
    nudge(
      grid.current?.querySelector<HTMLElement>(
        `[data-row="${row ?? ""}"][data-col="${col ?? ""}"]`,
      ) ?? null,
    );
    onGivenTap();
    return true;
  };

  const stopTimer = (): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const paint = (active: Stroke, cell: string, target: CellKind): void => {
    onChange((current) => markCell(current, day, cell, target), !active.changed);
    active.changed = true;
  };

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    const cell = cellAt(event.clientX, event.clientY);
    if (cell === null || state.done || (event.button !== 0 && event.button !== 2)) {
      return;
    }
    const strokeTool: Tool = event.button === 2 ? "water" : tool;
    const active: Stroke = {
      changed: false,
      last: cell,
      moved: false,
      start: cell,
      target: null,
      tool: strokeTool,
    };
    stroke.current = active;
    if (strokeTool === "water") {
      active.target = playerMark(state, cell) === "water" ? "empty" : "water";
      paint(active, cell, active.target);
      return;
    }
    stopTimer();
    timer.current = setTimeout(() => {
      timer.current = null;
      if (stroke.current === active && !active.moved) {
        const mark = playerMark(state, cell) === "water" ? "empty" : "water";
        paint(active, cell, mark);
        stroke.current = null;
      }
    }, LONG_PRESS_MS);
  };

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const active = stroke.current;
    const cell = cellAt(event.clientX, event.clientY);
    if (active === null || cell === null || cell === active.last) {
      return;
    }
    stopTimer();
    active.moved = true;
    if (active.target === null) {
      active.target = playerMark(state, active.start) === "ship" ? "empty" : "ship";
      paint(active, active.start, active.target);
    }
    paint(active, cell, active.target);
    active.last = cell;
  };

  const up = (): void => {
    stopTimer();
    const active = stroke.current;
    stroke.current = null;
    if (active === null || active.moved || givenTap(active.start)) {
      return;
    }
    if (active.tool === "ship") {
      onChange((current) => cycleCell(current, day, active.start), true);
    }
  };

  useEffect(() => stopTimer, []);

  const key = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!state.done && !givenTap(cellKey(row, col))) {
        onChange((current) => cycleCell(current, day, cellKey(row, col)), true);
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
    <div className="kr-board" style={cssVars({ "--kr-cols": String(day.cols) })}>
      {day.colClues.map((clue, col) => (
        <ClueNumber
          // Columns never reorder.
          key={`col-${String(col)}`}
          have={view.counts.cols[col] ?? 0}
          need={clue}
          label={`Столбец ${String(col + 1)}`}
        />
      ))}
      <span />
      <div
        ref={grid}
        className="kr-board__grid"
        role="group"
        aria-label={`Поле ${String(day.rows)} на ${String(day.cols)}`}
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
          const kind = view.kinds.get(id) ?? "empty";
          const given = view.locked.has(id);
          return (
            <button
              key={id}
              type="button"
              className={cx("kr-cell", `kr-cell--${kind}`, given && "kr-cell--given")}
              data-row={row}
              data-col={col}
              aria-label={`Строка ${String(row + 1)}, столбец ${String(col + 1)}: ${KIND_WORDS[kind]}${given ? ", подсказка, её не изменить" : ""}`}
              aria-disabled={given || state.done}
              onKeyDown={(event) => {
                key(event, row, col);
              }}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {kind === "ship" ? (
                  <rect className="kr-ship" x="14" y="14" width="72" height="72" rx="18" />
                ) : null}
                {kind === "water" ? (
                  <path className="kr-water" d="M22 50q7-12 14 0t14 0 14 0 14 0" />
                ) : null}
              </svg>
            </button>
          );
        })}
      </div>
      <div className="kr-board__rows">
        {day.rowClues.map((clue, row) => (
          <ClueNumber
            // Rows never reorder.
            key={`row-${String(row)}`}
            have={view.counts.rows[row] ?? 0}
            need={clue}
            label={`Строка ${String(row + 1)}`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Battleships of the day: find the fleet from the numbers beside the rows and columns.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Battleships(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, fleetStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("battleships", store.day ?? 0, fleetDaySchema),
    enabled: store.day !== null,
  });
  const [history, setHistory] = useState<Array<FleetState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const [tool, setTool] = useState<Tool>("ship");
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const day = query.data;
  const state = store.state ?? EMPTY;
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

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

  const change = (update: (current: FleetState) => FleetState, snapshot: boolean): void => {
    const current = latest.current;
    const next = update(current);
    if (next === current || day === undefined) {
      return;
    }
    if (snapshot) {
      setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    }
    latest.current = next;
    store.save(
      next,
      next.done ? "✓" : undefined,
      next.done ? battleshipsLegacyResult(next, day) : undefined,
    );
    if (next.done) {
      setAnnouncement("Решено");
      mascotReact("battleships", "win");
    }
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      День не загрузился.
    </p>
  );
  if (day !== undefined && store.day !== null) {
    const tray = fleetTray(day, fleetView(day, state).found);
    const size = `${String(day.rows)}×${String(day.cols)}`;
    const dayIndex = store.day;
    body = (
      <>
        {state.done ? (
          <p className="pb-status pb-status--lg pb-status--ok">
            <span className="pb-status__dot" aria-hidden="true" />⚓ Решено
          </p>
        ) : (
          <p className="pb-body" aria-live="polite">
            {hint ? GIVEN_HINT : "Числа — сколько клеток с кораблями в столбце и строке."}
          </p>
        )}
        <Board day={day} state={state} tool={tool} onChange={change} onGivenTap={showGivenHint} />
        <section className="kr-answer" aria-labelledby="fleet-title">
          <h2 id="fleet-title" className="pb-caption pb-muted">
            Флот
          </h2>
          <ul className="kr-fleet">
            {tray.map((ship, index) => (
              <li
                // The fleet is a fixed list; equal ships differ only by position.
                key={`${String(ship.size)}-${String(index)}`}
                className={cx("kr-fleet__ship", ship.done && "kr-fleet__ship--done")}
              >
                <span aria-hidden="true">
                  {"■".repeat(ship.size)}
                  {ship.done ? " ✓" : ""}
                </span>
                <span className="sr-only">
                  Корабль из {ship.size} клеток: {ship.done ? "найден" : "не найден"}
                </span>
              </li>
            ))}
          </ul>
        </section>
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading }) =>
                boardShareText({
                  badge: "🚢✅",
                  day: dayIndex,
                  elapsedMs,
                  leading,
                  link: `${LIVE_SITE}${GAME.path}`,
                  score: `${String(FULL_SCORE)}/${String(FULL_SCORE)}`,
                  size,
                  tier: tierEmoji("battleships", day.tier),
                })
              }
              label="Поделиться"
              copied="Скопировано!"
              manual="Скопируйте результат вручную:"
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) => fleetCard({ day, dayIndex, elapsedMs, leading })}
              gameColor={GAME.color}
              onAnnounce={setAnnouncement}
            />
            <p className="pb-body">
              <Link className="kr-link" to="/">
                Сыграть в другие игры дня
              </Link>
            </p>
          </>
        ) : (
          <div className="kr-row" role="group" aria-label="Инструменты">
            <Button
              variant="secondary"
              aria-pressed={tool === "ship"}
              className={cx(tool === "ship" && "kr-solid")}
              onClick={() => {
                setTool("ship");
              }}
            >
              Корабль
            </Button>
            <Button
              variant="secondary"
              aria-pressed={tool === "water"}
              className={cx(tool === "water" && "kr-solid")}
              onClick={() => {
                setTool("water");
              }}
            >
              Вода
            </Button>
            <Button
              variant="ghost"
              disabled={history.length === 0}
              onClick={() => {
                const previous = history.at(-1);
                if (previous !== undefined) {
                  setHistory(history.slice(0, -1));
                  latest.current = previous;
                  store.save(previous);
                }
              }}
            >
              Отменить
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                change(() => EMPTY, true);
              }}
            >
              Сбросить
            </Button>
          </div>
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
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={state.done ? "end" : "play"}
      announcement={announcement}
      overlay={state.done ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
