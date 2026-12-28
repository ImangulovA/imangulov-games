import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { useGameDay } from "@/hooks/use-game-day";
import { useGameLang } from "@/hooks/use-lang";
import { boardLegacyResult } from "@/lib/legacy/logic-boards";
import { helpOf, helpPenaltyMs, NO_HINTS_EMOJI, tookHints } from "@/lib/games/board-help";
import { kakuroHints } from "@/lib/games/board-hints";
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
  newKakuroState,
  nextWhite,
  toggleMark,
} from "@/lib/games/kakuro";
import type { KakuroDay, KakuroState } from "@/lib/games/kakuro";
import { mascotReact } from "@/lib/games/mascot-store";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { kakuroCard } from "@/lib/share-image/boards";

import { HintBar, HintPick, useHintedBoard } from "./BoardHelp";
import type { HintedBoard } from "./BoardHelp";
import { DigitPad, KakuroGrid, keyIsElsewhere } from "./KakuroGrid";
import { kakuroWords } from "./words";
import type { KakuroWords } from "./words";

const GAME = hubGame("kakuro");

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
  /** The board's hints: picking a cell to open and the cells to mark. */
  board: HintedBoard<KakuroState>;
}

/**
 * The board in play: the grid, the digit pad and the keyboard, as in the sandbox.
 *
 * @param props - The day, the state and where moves go.
 * @returns The board.
 */
function Play(props: PlayProps): ReactElement {
  const { day, state, words, onChange, board } = props;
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
      <HintPick board={board}>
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
          hints={board.cells}
        />
      </HintPick>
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
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  let state: KakuroState | null = null;
  if (day !== undefined) {
    state = store.state !== null && fitsDay(store.state, day) ? store.state : newKakuroState(day);
  }
  const rules = useMemo(() => (day === undefined ? null : kakuroHints(day)), [day]);
  const board = useHintedBoard<KakuroState>({
    commit: (next) => {
      if (day === undefined) {
        return;
      }
      store.save(next, next.done ? "✓" : undefined, next.done ? boardLegacyResult(day, helpOf(next)) : undefined);
      if (next.done) {
        setAnnouncement(words.solvedSay);
        // A logic puzzle says nothing about single moves: confetti and the glad mascot come only with the solved board.
        mascotReact("kakuro", "win");
      }
    },
    dayIndex: store.day,
    lang,
    rules,
    settle: (moved) =>
      day === undefined ? moved : { ...moved, done: isKakuroSolved(day.cells, moved.vals) },
    state,
  });
  const { change } = board;
  const help = state === null ? helpOf({ done: false }) : helpOf(state);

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
                  badge: tookHints(help) ? "🔢✅" : `🔢✅${NO_HINTS_EMOJI}`,
                  day: dayIndex,
                  elapsedMs: elapsedMs + helpPenaltyMs(help),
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
                kakuroCard({ day, dayIndex, elapsedMs: elapsedMs + helpPenaltyMs(help), lang, leading })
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
              board={board}
            />
            <div className="kr-row" role="group" aria-label={words.tools}>
              <Button variant="ghost" disabled={!board.canUndo} onClick={board.undo}>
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
