import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { useGameDay } from "@/hooks/use-game-day";
import { useIslandPress } from "@/hooks/use-island-press";
import { useGameLang } from "@/hooks/use-lang";
import { boardLegacyResult } from "@/lib/legacy/logic-boards";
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
} from "@/lib/games/nurikabe";
import type { NurikabeDay, NurikabeState } from "@/lib/games/nurikabe";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { cellKey } from "@/lib/games/train-tracks";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { islandsCard } from "@/lib/share-image/boards";

import { IslandMark } from "./IslandMark";
import { nurikabeWords } from "./words";
import type { NurikabeWords } from "./words";

const GAME = hubGame("nurikabe");
const MAX_HISTORY = 200;
const HINT_MS = 2500;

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

function Board(props: {
  words: NurikabeWords;
  day: NurikabeDay;
  state: NurikabeState;
  onChange: (change: (current: NurikabeState) => NurikabeState) => void;
  onGivenTap: () => void;
}): ReactElement {
  const { words, day, state, onChange, onGivenTap } = props;
  const grid = useRef<HTMLDivElement>(null);
  const view = nurikabeView(day, state);

  const given = (element: HTMLElement, key: string): boolean => {
    const [row, col] = key.split(",").map(Number);
    if (row === undefined || col === undefined || clueAt(day, row, col) === null) {
      return false;
    }
    nudge(element);
    onGivenTap();
    return true;
  };

  const pressOf = useIslandPress((key, dotOnly, element) => {
    if (!given(element, key)) {
      onChange((current) => cycleMark(current, day, key, dotOnly));
    }
  }, state.done);

  const keyDown = (event: KeyboardEvent<HTMLButtonElement>, row: number, col: number): void => {
    const key = cellKey(row, col);
    if (event.key === "Enter" || event.key === " " || event.key === ".") {
      event.preventDefault();
      if (!state.done && !given(event.currentTarget, key)) {
        onChange((current) => cycleMark(current, day, key, event.key === "."));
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
            )}
            data-row={row}
            data-col={col}
            aria-label={words.cell(row + 1, col + 1, `${content}${conflict ? words.conflictSuffix : ""}`)}
            aria-disabled={clue !== null || state.done}
            {...pressOf(id)}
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
  const [history, setHistory] = useState<Array<NurikabeState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const day = query.data;
  const state = store.state ?? EMPTY_NURIKABE;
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

  const change = (update: (current: NurikabeState) => NurikabeState): void => {
    const current = latest.current;
    const next = update(current);
    if (next === current || day === undefined) {
      return;
    }
    setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    latest.current = next;
    store.save(next, next.done ? "✓" : undefined, next.done ? boardLegacyResult(day) : undefined);
    if (next.done) {
      setAnnouncement(words.solved);
      mascotReact("nurikabe", "win");
    } else if (nurikabeView(day, next).islands > nurikabeView(day, current).islands) {
      // The sandbox's mascot cheers when an island is finished.
      mascotReact("nurikabe", "good");
    }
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
        <Board words={words} day={day} state={state} onChange={change} onGivenTap={showGivenHint} />
        {state.done ? null : (
          <p className="pb-caption pb-muted">{words.islands(islands, countClues(day))}</p>
        )}
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: "🏝️✅",
                  day: dayIndex,
                  elapsedMs,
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
              card={({ elapsedMs, leading }) => islandsCard({ day, dayIndex, elapsedMs, lang, leading })}
              gameColor={GAME.color}
              lang={lang}
              onAnnounce={setAnnouncement}
            />
            <DayNav game={game} day={dayIndex} lang={lang} />
          </>
        ) : (
          <div className="kr-row" role="group" aria-label={words.tools}>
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
      overlay={state.done ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
