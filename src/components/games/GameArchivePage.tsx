import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Archive } from "@/components/games/Archive";
import { GamePage } from "@/components/games/GamePage";
import { Loader } from "@/components/games/Loader";
import { useAccount } from "@/hooks/use-account";
import { useTakenDays } from "@/hooks/use-taken-days";
import { dayIndexSince } from "@/lib/game/calendar";
import { dayRangeOf, lastOpenDay } from "@/lib/games/day-ranges";
import { loadProgress } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";
import { hubGame } from "@/lib/hub/games";
import { RESULTS_GAMES } from "@/lib/results/games";

const WORDS = new Map([
  [
    "ru",
    {
      back: "Сегодняшний день",
      day: "День",
      done: "пройден",
      following: "Следующий день →",
      future: "превью",
      lang: "ru",
      loading: "Загрузка…",
      previous: "← Предыдущий день",
      started: "начат",
      title: "Архив",
    },
  ],
  [
    "en",
    {
      back: "Today's puzzle",
      day: "Day",
      done: "solved",
      following: "Next day →",
      future: "preview",
      lang: "en",
      loading: "Loading…",
      previous: "← Previous day",
      started: "started",
      title: "Archive",
    },
  ],
]);

/** Props of {@link GameArchivePage}. */
export interface GameArchivePageProps {
  /** Hub id of the game. */
  game: string;
}

/**
 * A game's archive on a page of its own, as the originals' `/archive` route: every open day as a calendar, coloured
 * by this browser's progress. The site owner also sees the days after today (`src/lib/games/day-ranges.ts`).
 *
 * @param props - The game.
 * @returns The page.
 */
export function GameArchivePage(props: GameArchivePageProps): ReactElement {
  const game = hubGame(props.game);
  const lang = RESULTS_GAMES.get(game.id)?.lang ?? "ru";
  const words = WORDS.get(lang) ?? [...WORDS.values()][0];
  const unlocked = useAccount().user?.admin === true;
  const [state, setState] = useState<{ today: number; progress: Progress } | null>(null);
  useEffect(() => {
    setState({ progress: loadProgress(), today: dayIndexSince(game.anchor, Date.now()) });
  }, [game.anchor]);
  const taken = useTakenDays(game.id, state?.progress ?? null);
  if (words === undefined) {
    throw new Error(`No archive words for ${lang}`);
  }
  const last = state === null ? null : lastOpenDay(dayRangeOf(game.id), state.today, unlocked);
  return (
    <GamePage game={game} lang={words.lang} title={words.title} back={words.back}>
      {state === null || last === null || game.route === null ? (
        <Loader label={words.loading} />
      ) : (
        <Archive
          game={game}
          route={game.route}
          day={state.today}
          today={state.today}
          last={last}
          progress={state.progress}
          taken={taken}
          words={words}
          neighbours={false}
        />
      )}
    </GamePage>
  );
}
