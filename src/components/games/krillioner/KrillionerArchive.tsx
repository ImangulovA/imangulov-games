import { useQueries } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Archive } from "@/components/games/Archive";
import { Loader } from "@/components/games/Loader";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { gameDayQuery } from "@/lib/games/day-data";
import { isFinished, KRILLIONER_EDITION, krillionerDaySchema } from "@/lib/games/krillioner";
import type { KrillionerDay, KrillionerEdition, Mode, ModeState } from "@/lib/games/krillioner";
import { emptyProgress } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";

import { GAME_COLOR } from "./colors";
import { useEdition } from "./edition";
import { useKrillionerToday } from "./use-today";
import { loadModeState } from "./net";

const WORDS = {
  en: {
    day: "Day",
    done: "both modes played",
    following: "Next day →",
    future: "preview",
    lang: "en",
    loading: "Loading…",
    previous: "← Previous day",
    started: "started",
    title: "Archive",
    today: "Today's game",
  },
  ru: {
    day: "День",
    done: "сыграны оба режима",
    following: "Следующий день →",
    future: "превью",
    lang: "ru",
    loading: "Загрузка…",
    previous: "← Предыдущий день",
    started: "начат",
    title: "Архив",
    today: "К сегодняшней игре",
  },
};

/** Saved states of both modes, by day index. */
type Saved = ReadonlyArray<Record<Mode, ModeState | null>>;

/**
 * This browser's play of every day as the shared archive calendar reads it: a day is finished when both modes are,
 * started when one mode has an answer or a running clock.
 *
 * @param saved - States of both modes by day index.
 * @param days - Day files by day index; undefined while one loads.
 * @param edition - The edition; the main one when left out.
 * @returns Progress with the game's days only.
 */
export function archiveProgress(
  saved: Saved,
  days: ReadonlyArray<Readonly<KrillionerDay> | undefined>,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): Progress {
  const progress = emptyProgress();
  const entries: Progress["days"][string] = {};
  saved.forEach((states, index) => {
    const day = days[index];
    const started = edition.modes.filter((mode) => states[mode] !== null);
    if (started.length === 0) {
      return;
    }
    const finished =
      day !== undefined &&
      edition.modes.every((mode) => {
        const state = states[mode];
        return state !== null && isFinished(state, day[mode]);
      });
    entries[String(index)] = { finished, state: null, summary: "" };
  });
  progress.days[edition.id] = entries;
  return progress;
}

/**
 * The archive of «Кто хочет стать криллионером?»: the shared month calendar from day 0 to the newest day, each day
 * coloured by this browser's play and opening the game on that day.
 *
 * @returns The page.
 */
export function KrillionerArchive(): ReactElement {
  const today = useKrillionerToday();
  const { lang } = useLang();
  return today === null ? <Loader label={WORDS[lang].loading} /> : <ArchiveOn today={today} />;
}

/**
 * The archive page up to today, or up to the newest built day for the site owner.
 *
 * @param props - Today's day.
 * @param props.today - Today's day index.
 * @returns The page.
 */
function ArchiveOn(props: { today: number }): ReactElement {
  const { today } = props;
  // Days after today show only for the site owner, up to the newest built day (as the other games' archives).
  const edition = useEdition();
  const last = useAccount().user?.admin === true ? edition.lastDay : today;
  const { lang } = useLang();
  const words = WORDS[lang];
  const [saved, setSaved] = useState<Saved | null>(null);
  useEffect(() => {
    setSaved(
      Array.from({ length: last + 1 }, (_, day) => ({
        common: edition.modes.includes("common") ? loadModeState("common", day, edition) : null,
        rare: loadModeState("rare", day, edition),
      })),
    );
  }, [last, edition]);
  const days = useQueries({
    queries: Array.from({ length: last + 1 }, (_, day) =>
      gameDayQuery(edition.id, day, krillionerDaySchema),
    ),
  });
  const loaded = days.every((query) => !query.isPending);
  return (
    <div className="pb-root" lang={lang}>
      <div className="pb-game pb-game--page pb-grain" style={cssVars({ "--pb-game": GAME_COLOR })}>
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">{edition.names[lang]}</p>
              <h1 className="pb-title">{words.title}</h1>
            </div>
            <div className="kr-page__tools">
              <Link className="pb-btn pb-btn--secondary kr-solid" to={edition.path}>
                {words.today}
              </Link>
              <ThemeSwitch />
              <LangSwitch />
            </div>
          </div>
          {saved === null || !loaded ? (
            <Loader label={words.loading} />
          ) : (
            <Archive
              game={{ anchor: edition.anchor, id: edition.id }}
              route={edition.path}
              day={today}
              today={today}
              last={last}
              progress={archiveProgress(
                saved,
                days.map((query) => query.data),
                edition,
              )}
              words={words}
              neighbours={false}
            />
          )}
        </main>
      </div>
    </div>
  );
}
