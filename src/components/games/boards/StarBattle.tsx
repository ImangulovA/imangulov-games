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
import { mascotReact } from "@/lib/games/mascot-store";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import {
  checkStars,
  cycledMark,
  dottedMark,
  markAt,
  markStar,
  newStarState,
  starDaySchema,
  starStateSchema,
} from "@/lib/games/star-battle";
import type { StarDay, StarState } from "@/lib/games/star-battle";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { starsCard } from "@/lib/share-image/boards";

import { StarGrid } from "./StarGrid";
import type { StarInput } from "./StarGrid";
import { starWords } from "./words";

const GAME = hubGame("star-battle");
const EMPTY: StarState = { done: false, marks: [] };
const MAX_HISTORY = 200;

/**
 * Star Battle of the day: two stars in every row, column and region, none touching.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function StarBattle(props: { requestedDay?: number }): ReactElement {
  const lang = useGameLang(GAME.id);
  const words = starWords(lang);
  const game = localGame(GAME, lang);
  const store = useGameDay(GAME.id, GAME.anchor, starStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("star-battle", store.day ?? 0, starDaySchema),
    enabled: store.day !== null,
  });
  const [history, setHistory] = useState<Array<StarState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const saved = store.state ?? EMPTY;
  const state = day !== undefined && saved.marks.length !== day.size ? newStarState(day) : saved;
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

  const change = (update: (current: StarState) => StarState): void => {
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
      mascotReact("star-battle", "win");
    } else if (checkStars(day, next.marks).bad.size > checkStars(day, current.marks).bad.size) {
      // The prototype's mascot frowns when the number of conflicts grows.
      mascotReact("star-battle", "bad");
    }
  };

  const input = (puzzle: StarDay, row: number, col: number, kind: StarInput): void => {
    change((current) => {
      const mark = markAt(current.marks, row, col);
      return markStar(current, puzzle, [row, col], kind === "cycle" ? cycledMark(mark) : dottedMark(mark));
    });
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      {words.notLoaded}
    </p>
  );
  if (day !== undefined && store.day !== null) {
    const size = `${String(day.size)}×${String(day.size)}`;
    const dayIndex = store.day;
    const check = checkStars(day, state.marks);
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
        <StarGrid
          regions={day.regions}
          marks={state.marks}
          bad={check.bad}
          locked={state.done}
          label={words.field(day.size, day.size)}
          cellLabel={(row, col, mark, bad) =>
            words.cell(row, col, `${words.marks[mark]}${bad ? words.badSuffix : ""}`)
          }
          onInput={(row, col, kind) => {
            input(day, row, col, kind);
          }}
        />
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: "⭐✅",
                  day: dayIndex,
                  elapsedMs,
                  leading,
                  topTenth,
                  link: `${LIVE_SITE}${GAME.path}`,
                  size,
                  tier: tierEmoji("star-battle", day.difficulty),
                })
              }
              label={words.share}
              copied={words.copied}
              manual={words.manual}
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) => starsCard({ day, dayIndex, elapsedMs, lang, leading })}
              gameColor={GAME.color}
              lang={lang}
              onAnnounce={setAnnouncement}
            />
            <DayNav game={game} day={dayIndex} lang={lang} />
          </>
        ) : (
          <>
            <p className="pb-caption pb-muted">{words.hint}</p>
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
                  change(() => newStarState(day));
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
      phase={state.done ? "end" : "play"}
      announcement={announcement}
      overlay={state.done ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
