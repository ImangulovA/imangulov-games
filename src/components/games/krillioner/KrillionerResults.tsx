import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";

import { ResultsDayTable, resultsWordsOf } from "@/components/games/GameResults";
import { Loader } from "@/components/games/Loader";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { useResultsTable } from "@/hooks/use-results";
import { gameDayQuery } from "@/lib/games/day-data";
import {
  formatRub,
  isFinished,
  dateKeyOf,
  krillionerDaySchema,
  MODE_NAMES,
  tableResultOf,
} from "@/lib/games/krillioner";
import type { KrillionerEdition, Mode, ModeState } from "@/lib/games/krillioner";
import type { Lang } from "@/lib/lang";
import type { ResultsFilter } from "@/lib/results/client";
import type { ResultsGame } from "@/lib/results/games";

import { GAME_COLOR } from "./colors";
import { useEdition } from "./edition";
import { useKrillionerToday } from "./use-today";
import { loadModeState, useKrillionerSynced } from "./net";

const NBSP = "\u00A0";

const MODE_GROUP: Readonly<Record<Lang, string>> = { en: "Mode", ru: "Режим" };
const SCORE_LABEL: Readonly<Record<Lang, string>> = { en: "Money", ru: "Сумма" };

/**
 * The table of one mode as {@link ResultsDayTable} reads it: money of the day in the page's currency, no time column.
 *
 * @param mode - The mode.
 * @param lang - Language of the page.
 * @param edition - The edition.
 * @returns The table's game.
 */
function tableGame(mode: Mode, lang: Lang, edition: Readonly<KrillionerEdition>): ResultsGame {
  return {
    colsOf: () => null,
    formatScore: (score: number) => formatRub(score, NBSP, lang),
    lang,
    legacyId: edition.tables[mode],
    outcomeOf: () => "solved",
    scoreLabel: SCORE_LABEL[lang],
    scoreOf: () => null,
    stats: null,
    untimed: true,
  };
}

/**
 * Calendar date of a day (`dateKeyOf`).
 *
 * @param day - Day index.
 * @param edition - The edition.
 * @returns Noon of that day.
 */
function dateOfDay(day: number, edition: Readonly<KrillionerEdition>): Date {
  return new Date(`${dateKeyOf(day, edition)}T12:00:00`);
}

/** Props of {@link KrillionerResults}. */
export interface KrillionerResultsProps {
  /** Day asked for in the address; the day on the game page otherwise. */
  requestedDay: number | undefined;
  /** Mode asked for in the address. */
  mode: Mode;
}

/**
 * The tables of the day of «Кто хочет стать криллионером?»: one per mode, switched by chips, with the filters and the
 * day switcher of the other games' tables. Today's table opens once the player has finished that mode.
 *
 * @param props - Day and mode.
 * @returns The page.
 */
export function KrillionerResults(props: KrillionerResultsProps): ReactElement {
  const today = useKrillionerToday();
  const { lang } = useLang();
  return today === null ? (
    <Loader label={resultsWordsOf(lang)?.loading ?? ""} />
  ) : (
    <ResultsOn mode={props.mode} requestedDay={props.requestedDay} today={today} />
  );
}

/**
 * The tables up to today.
 *
 * @param props - Day, mode and today's day.
 * @returns The page.
 */
function ResultsOn(props: KrillionerResultsProps & { today: number }): ReactElement {
  const { requestedDay, mode, today } = props;
  const { lang } = useLang();
  const words = resultsWordsOf(lang);
  const edition = useEdition();
  const spec = tableGame(mode, lang, edition);
  const account = useAccount();
  const navigate = useNavigate();
  const query = useQuery(gameDayQuery(edition.id, today, krillionerDaySchema));
  // Read after mounting, and again when the account sync brings this day from another device.
  const [saved, setSaved] = useState<{ state: ModeState | null } | null>(null);
  const [revision, setRevision] = useState(0);
  useKrillionerSynced(
    today,
    useCallback(() => {
      setRevision((each) => each + 1);
    }, []),
    edition,
  );
  useEffect(() => {
    setSaved({ state: loadModeState(mode, today, edition) });
  }, [mode, today, revision, edition]);
  const state = saved?.state ?? null;
  const [filter, setFilter] = useState<ResultsFilter>("all");
  const day = Math.max(0, Math.min(requestedDay ?? today, today));
  const prompts = query.data?.[mode];
  const loaded = saved !== null && prompts !== undefined;
  const done = state !== null && prompts !== undefined && isFinished(state, prompts) ? state : null;
  const finished = done !== null;
  const mine = done === null ? null : tableResultOf(mode, done.answers);
  const locked = day === today && !finished;
  const signedIn = account.user !== null;
  const active = filter === "friends" && !signedIn ? "all" : filter;
  const table = useResultsTable(
    edition.tables[mode],
    day,
    active,
    day === today ? mine : null,
    loaded && !locked,
  );

  let body: ReactElement = <Loader label={words?.loading ?? ""} />;
  if (words !== undefined && loaded) {
    const pages = table.data?.pages ?? [];
    const first = pages[0] ?? null;
    const rows = pages.flatMap((page) => page?.rows ?? []);
    const filters = [...words.filters].filter(([id]) => signedIn || id !== "friends");
    const date = new Intl.DateTimeFormat(words.locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateOfDay(day, edition));
    let tableBody: ReactElement;
    if (table.loading) {
      tableBody = (
        <p className="pb-body pb-muted" role="status">
          {words.loading}
        </p>
      );
    } else if (table.failed) {
      tableBody = (
        <p className="pb-body" role="status">
          {words.failed}
        </p>
      );
    } else {
      tableBody = (
        <>
          <p className="pb-body pb-muted" role="status">
            {words.players}: {first?.players ?? 0}
            {active === "all" ? "" : ` · ${words.shown}: ${String(first?.total ?? 0)}`}
          </p>
          {rows.length === 0 ? (
            <p className="pb-body">{words.empty}</p>
          ) : (
            <ResultsDayTable
              spec={spec}
              words={words}
              day={day}
              rows={rows}
              mine={first?.me ?? null}
            />
          )}
          {table.more === null ? null : (
            <div className="kr-row">
              <Button variant="secondary" className="kr-solid" onClick={table.more}>
                {words.more}
              </Button>
            </div>
          )}
        </>
      );
    }
    const dayLink = (to: number | null, label: string, arrow: string): ReactElement =>
      to === null ? (
        <Button variant="icon" aria-label={label} disabled>
          <span aria-hidden="true">{arrow}</span>
        </Button>
      ) : (
        <Link
          className="pb-btn pb-btn--icon"
          to={`${edition.path}/results`}
          search={{ day: to === today ? undefined : to, mode }}
          aria-label={label}
        >
          <span aria-hidden="true">{arrow}</span>
        </Link>
      );
    body = (
      <>
        {edition.modes.length < 2 ? null : (
          <div className="pb-chip-group" role="group" aria-label={MODE_GROUP[lang]}>
            {edition.modes.map((each) => (
              <button
                key={each}
                type="button"
                className="pb-chip kr-chip-filter"
                aria-pressed={each === mode}
                onClick={() => {
                  void navigate({
                    search: { day: day === today ? undefined : day, mode: each },
                    to: `${edition.path}/results`,
                  });
                }}
              >
                {MODE_NAMES[lang][each]}
              </button>
            ))}
          </div>
        )}
        <div className="kr-daynav">
          {dayLink(day > 0 ? day - 1 : null, words.previous, "←")}
          <p className="kr-card__title" aria-live="polite">
            {words.day} {day} · {date}
          </p>
          {dayLink(day < today ? day + 1 : null, words.next, "→")}
        </div>
        {locked ? (
          <div className="kr-card">
            <p className="pb-body">{words.locked}</p>
            <div className="kr-row">
              <Link className="pb-btn pb-btn--secondary kr-solid" to={edition.path}>
                {words.play}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="pb-chip-group" role="group" aria-label={words.who}>
              {filters.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="pb-chip kr-chip-filter"
                  aria-pressed={active === id}
                  onClick={() => {
                    setFilter(id);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {tableBody}
          </>
        )}
      </>
    );
  }

  return (
    <div className="pb-root" lang={lang}>
      <div className="pb-game pb-game--page pb-grain" style={cssVars({ "--pb-game": GAME_COLOR })}>
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">{edition.names[lang]}</p>
              <h1 className="pb-title">{words?.title}</h1>
            </div>
            <div className="kr-page__tools">
              <Link className="pb-btn pb-btn--secondary kr-solid" to={edition.path}>
                {words?.today}
              </Link>
              <ThemeSwitch />
              <LangSwitch />
            </div>
          </div>
          {body}
        </main>
      </div>
    </div>
  );
}
