import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { useGameDay } from "@/hooks/use-game-day";
import { useGameLang } from "@/hooks/use-lang";
import { boardLegacyResult } from "@/lib/legacy/logic-boards";
import { gameDayQuery } from "@/lib/games/day-data";
import {
  enterDigit,
  eraseCell,
  firstWhite,
  fitsDay,
  isKakuroSolved,
  kakuroConflicts,
  kakuroDaySchema,
  kakuroStateSchema,
  kakuroStatus,
  newKakuroState,
  nextWhite,
  toggleMark,
} from "@/lib/games/kakuro";
import type { KakuroDay, KakuroState } from "@/lib/games/kakuro";
import { mascotReact } from "@/lib/games/mascot-store";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { kakuroCard } from "@/lib/share-image/boards";

import { DigitPad, KakuroGrid, keyIsElsewhere } from "./KakuroGrid";
import { kakuroWords } from "./words";
import type { KakuroWords } from "./words";

const GAME = hubGame("kakuro");
const MAX_HISTORY = 200;

const ARROWS = new Map<string, readonly [number, number]>([
  ["ArrowDown", [1, 0]],
  ["ArrowLeft", [0, -1]],
  ["ArrowRight", [0, 1]],
  ["ArrowUp", [-1, 0]],
]);
const ERASE_KEYS = new Set(["Backspace", "Delete", "0"]);
const PENCIL_KEYS = new Set(["p", "P", "з", "З"]);

interface PlayProps {
  day: KakuroDay;
  state: KakuroState;
  words: KakuroWords;
  onChange: (update: (current: KakuroState) => KakuroState) => void;
}

/**
 * The board in play: the grid, the digit pad and the keyboard, as in the sandbox.
 *
 * @param props - The day, the state and where moves go.
 * @returns The board.
 */
function Play(props: PlayProps): ReactElement {
  const { day, state, words, onChange } = props;
  const [selected, setSelected] = useState<readonly [number, number] | null>(() =>
    firstWhite(day.cells),
  );
  const [pencil, setPencil] = useState(false);
  const bad = kakuroConflicts(day.cells, state.vals);

  const digit = (value: number): void => {
    if (selected === null) {
      return;
    }
    const move = [selected[0], selected[1], value] as const;
    onChange((current) =>
      pencil ? toggleMark(day.cells, current, move) : enterDigit(day.cells, current, move),
    );
  };
  const erase = (): void => {
    if (selected !== null) {
      onChange((current) => eraseCell(day.cells, current, selected));
    }
  };

  const onKey = useRef<((event: KeyboardEvent) => void) | null>(null);
  onKey.current = (event: KeyboardEvent): void => {
    if (keyIsElsewhere(event)) {
      return;
    }
    const { key } = event;
    const step = ARROWS.get(key);
    if (/^[1-9]$/u.test(key)) {
      digit(Number(key));
    } else if (ERASE_KEYS.has(key)) {
      erase();
    } else if (PENCIL_KEYS.has(key)) {
      setPencil((on) => !on);
    } else if (step !== undefined) {
      event.preventDefault();
      const next = nextWhite(day.cells, selected ?? [0, 0], step);
      if (next !== null) {
        setSelected(next);
      }
    }
  };
  useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      onKey.current?.(event);
    };
    window.addEventListener("keydown", listen);
    return () => {
      window.removeEventListener("keydown", listen);
    };
  }, []);

  return (
    <>
      <KakuroGrid
        cells={day.cells}
        vals={state.vals}
        marks={state.marks}
        selected={selected}
        bad={bad}
        locked={false}
        words={words}
        onSelect={(row, col) => {
          setSelected([row, col]);
        }}
      />
      <DigitPad
        words={words}
        pencil={pencil}
        onDigit={digit}
        onErase={erase}
        onPencil={() => {
          setPencil((on) => !on);
        }}
      />
    </>
  );
}

/**
 * Какуро: write digits 1-9 so that every run gives its sum with no repeats. Day data from the logic-puzzles sandbox
 * (`kakuro/daily/schedule.json`), copied by `scripts/sync-days.ts`.
 *
 * @param props - The requested day, if any.
 * @param props.requestedDay - Day from the address, for the archive.
 * @returns The game page.
 */
export function Kakuro(props: { requestedDay?: number }): ReactElement {
  const lang = useGameLang(GAME.id);
  const words = kakuroWords(lang);
  const game = localGame(GAME, lang);
  const store = useGameDay(GAME.id, GAME.anchor, kakuroStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("kakuro", store.day ?? 0, kakuroDaySchema),
    enabled: store.day !== null,
  });
  const [history, setHistory] = useState<Array<KakuroState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  let state: KakuroState | null = null;
  if (day !== undefined) {
    state = store.state !== null && fitsDay(store.state, day) ? store.state : newKakuroState(day);
  }
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

  const change = (update: (current: KakuroState) => KakuroState, snapshot: boolean): void => {
    const current = latest.current;
    if (current === null || day === undefined || current.done) {
      return;
    }
    const moved = update(current);
    if (moved === current) {
      return;
    }
    const next = { ...moved, done: isKakuroSolved(day.cells, moved.vals) };
    if (snapshot) {
      setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    }
    latest.current = next;
    store.save(next, next.done ? "✓" : undefined, next.done ? boardLegacyResult(day) : undefined);
    if (next.done) {
      setAnnouncement(words.solvedSay);
      mascotReact("kakuro", "win");
      return;
    }
    const before = kakuroStatus(day.cells, current.vals);
    const after = kakuroStatus(day.cells, next.vals);
    if (after.bad > before.bad) {
      mascotReact("kakuro", "bad");
    } else if (after.good > before.good) {
      mascotReact("kakuro", "good");
    }
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      {words.notLoaded}
    </p>
  );
  if (day !== undefined && state !== null && store.day !== null) {
    const size = `${String(day.rows)}×${String(day.cols)}`;
    const dayIndex = store.day;
    body = (
      <>
        {state.done ? (
          <p className="pb-status pb-status--lg pb-status--ok">
            <span className="pb-status__dot" aria-hidden="true" />
            {words.solved}
          </p>
        ) : (
          <p className="pb-body">{words.intro}</p>
        )}
        {state.done ? (
          <>
            <KakuroGrid
              cells={day.cells}
              vals={state.vals}
              marks={state.marks}
              selected={null}
              bad={new Set()}
              locked
              words={words}
            />
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: "🔢✅",
                  day: dayIndex,
                  elapsedMs,
                  leading,
                  topTenth,
                  link: `${LIVE_SITE}${GAME.path}`,
                  size,
                  tier: tierEmoji("kakuro", day.difficulty),
                })
              }
              label={words.share}
              copied={words.copied}
              manual={words.manual}
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) =>
                kakuroCard({ day, dayIndex, elapsedMs, lang, leading })
              }
              gameColor={GAME.color}
              lang={lang}
              onAnnounce={setAnnouncement}
            />
            <DayNav game={game} day={dayIndex} lang={lang} />
          </>
        ) : (
          <>
            <Play
              key={dayIndex}
              day={day}
              state={state}
              words={words}
              onChange={(update) => {
                change(update, true);
              }}
            />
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
                  change(() => newKakuroState(day), true);
                }}
              >
                {words.reset}
              </Button>
            </div>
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
      overlay={state?.done === true ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
