import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { boardLegacyResult } from "@/lib/legacy/logic-boards";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import { akariDaySchema, akariStateSchema, cycleAkari, EMPTY_AKARI, toggleAkariDot } from "@/lib/games/akari";
import type { AkariState } from "@/lib/games/akari";
import { gameDayQuery } from "@/lib/games/day-data";
import { boardShareText, tierEmoji } from "@/lib/games/share-rows";
import { useGameLang } from "@/hooks/use-lang";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import { akariCard } from "@/lib/share-image/boards";

import { AkariField } from "./AkariField";
import { akariWords } from "./words";

const GAME = hubGame("akari");
const MAX_HISTORY = 200;

/**
 * Akari of the day: light every white cell with bulbs that never light each other, matching the numbers.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Akari(props: { requestedDay?: number }): ReactElement {
  const lang = useGameLang(GAME.id);
  const words = akariWords(lang);
  const game = localGame(GAME, lang);
  const store = useGameDay(GAME.id, GAME.anchor, akariStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("akari", store.day ?? 0, akariDaySchema),
    enabled: store.day !== null,
  });
  const [history, setHistory] = useState<Array<AkariState>>([]);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const state = store.state ?? EMPTY_AKARI;
  const latest = useRef(state);

  useEffect(() => {
    latest.current = state;
  });

  const change = (update: (current: AkariState) => AkariState): void => {
    const current = latest.current;
    const next = update(current);
    if (next === current || day === undefined || current.done) {
      return;
    }
    setHistory((past) => [...past, current].slice(-MAX_HISTORY));
    latest.current = next;
    store.save(next, next.done ? "✓" : undefined, next.done ? boardLegacyResult(day) : undefined);
    if (next.done) {
      setAnnouncement(words.solved);
      mascotReact("akari", "win");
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
        <AkariField
          grid={day.grid}
          bulbs={state.bulbs}
          dots={state.dots}
          words={words}
          disabled={state.done}
          onTap={(key) => {
            change((current) => cycleAkari(current, day.grid, key));
          }}
          onDot={(key) => {
            change((current) => toggleAkariDot(current, day.grid, key));
          }}
        />
        {state.done ? (
          <>
            <ShareButton
              text={({ elapsedMs, leading, topTenth }) =>
                boardShareText({
                  badge: "💡✅",
                  day: dayIndex,
                  elapsedMs,
                  leading,
                  topTenth,
                  link: `${LIVE_SITE}${GAME.path}`,
                  size,
                  tier: tierEmoji("akari", day.difficulty),
                })
              }
              label={words.share}
              copied={words.copied}
              manual={words.manual}
              onAnnounce={setAnnouncement}
            />
            <ShareImage
              card={({ elapsedMs, leading }) => akariCard({ day, dayIndex, elapsedMs, lang, leading })}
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
                change(() => EMPTY_AKARI);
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
