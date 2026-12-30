import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Avatar } from "@/components/account/Avatar";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { useAccount } from "@/hooks/use-account";
import { useGameLang } from "@/hooks/use-lang";
import { useResultsTable } from "@/hooks/use-results";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { formatPlayTime } from "@/lib/game/timer";
import { entryOf, loadProgress } from "@/lib/games/progress";
import { hubGame, localGame } from "@/lib/hub/games";
import type { GameRoute } from "@/lib/hub/games";
import { readLegacyDay } from "@/lib/legacy/storage";
import type { ResultRow, ResultsFilter } from "@/lib/results/client";
import { dayResultOf, RESULTS_GAMES, tableColsOf } from "@/lib/results/games";
import type { ResultsGame } from "@/lib/results/games";

import { Loader } from "./Loader";

/** Address of a game's table of the day, as on the live site. */
export type ResultsRoute = `${Exclude<GameRoute, "/kotoryb">}/results`;

/** Captions of a table of the day. */
export interface ResultsWords {
  title: string;
  previous: string;
  next: string;
  playDay: string;
  openDay: string;
  locked: string;
  play: string;
  failed: string;
  who: string;
  filters: ReadonlyMap<ResultsFilter, string>;
  loading: string;
  empty: string;
  players: string;
  shown: string;
  place: string;
  player: string;
  time: string;
  more: string;
  you: string;
  gaveUp: string;
  archive: string;
  anon: string;
  today: string;
  day: string;
  locale: string;
  caption: (day: number) => string;
}

/** Captions of the originals' `routes/results/+page.svelte` (`T`), Russian and English. */
const WORDS: ReadonlyMap<ResultsGame["lang"], ResultsWords> = new Map([
  [
    "ru",
    {
      anon: "Аноним",
      archive: "из архива",
      caption: (day: number) => `Результаты игроков за день ${String(day)}`,
      day: "День",
      empty: "Здесь пока пусто.",
      failed: "Таблица сейчас недоступна. Попробуйте позже.",
      filters: new Map<ResultsFilter, string>([
        ["all", "Все"],
        ["friends", "Друзья"],
        ["users", "Вошедшие"],
        ["anon", "Анонимы"],
      ]),
      gaveUp: "сдался",
      loading: "Загружаю таблицу…",
      locale: "ru-RU",
      locked: "Таблица сегодняшнего выпуска откроется, когда вы его доиграете.",
      more: "Показать ещё",
      next: "Следующий день",
      openDay: "Открыть этот день",
      place: "Место",
      play: "Играть",
      playDay: "Играть этот день",
      player: "Игрок",
      players: "Игроков",
      previous: "Предыдущий день",
      shown: "показано",
      time: "Время",
      title: "Таблица дня",
      today: "К сегодняшней игре",
      who: "Кого показывать",
      you: "Вы",
    },
  ],
  [
    "en",
    {
      anon: "Anonymous",
      archive: "from archive",
      caption: (day: number) => `Players' results for day ${String(day)}`,
      day: "Day",
      empty: "Nothing here yet.",
      failed: "Could not load the leaderboard. Try again later.",
      filters: new Map<ResultsFilter, string>([
        ["all", "All"],
        ["friends", "Friends"],
        ["users", "Signed in"],
        ["anon", "Anonymous"],
      ]),
      gaveUp: "gave up",
      loading: "Loading…",
      locale: "en-US",
      locked: "Today's leaderboard opens once you finish today's puzzle.",
      more: "Show more",
      next: "Next day",
      openDay: "Open this day",
      place: "Place",
      play: "Play",
      playDay: "Play this day",
      player: "Player",
      players: "Players",
      previous: "Previous day",
      shown: "shown",
      time: "Time",
      title: "Daily leaderboard",
      today: "To today's game",
      who: "Who to show",
      you: "You",
    },
  ],
]);

/**
 * Captions of a table of the day in one language.
 *
 * @param lang - Language of the table.
 * @returns The captions.
 */
export function resultsWordsOf(lang: ResultsGame["lang"]): ResultsWords | undefined {
  return WORDS.get(lang);
}

interface TableProps {
  spec: ResultsGame;
  words: ResultsWords;
  day: number;
  rows: ReadonlyArray<ResultRow>;
  mine: ResultRow | null;
}

function rowKey(row: Readonly<ResultRow>, index: number): string {
  return `${row.tag}-${String(row.place ?? "x")}-${String(index)}`;
}

function Row(props: {
  row: ResultRow;
  spec: ResultsGame;
  words: ResultsWords;
  cols: ReadonlyArray<string>;
}): ReactElement {
  const { row, spec, words, cols } = props;
  const name = row.name ?? `${words.anon} ··${row.tag}`;
  return (
    <tr className={cx(row.me && "kr-table__me")}>
      <td className="kr-table__num">{row.place ?? "—"}</td>
      <th scope="row" className="kr-table__name">
        <span className="kr-table__who">
          <Avatar
            name={row.name ?? ""}
            initial={row.name === null ? "?" : undefined}
            pid={row.pid}
            version={row.avatar}
            size="sm"
          />
          {row.pid === null || row.pid === undefined ? (
            name
          ) : (
            <Link className="kr-link" to="/u/$pid" params={{ pid: row.pid }}>
              {name}
            </Link>
          )}
        </span>
        {row.me ? <span className="kr-badge kr-badge--win">{words.you}</span> : null}
        {row.archive ? <span className="kr-badge">{words.archive}</span> : null}
        {row.outcome === "gave_up" ? <span className="kr-badge">{words.gaveUp}</span> : null}
      </th>
      {spec.scoreLabel === null ? null : (
        <td className="kr-table__num">{row.score === null ? "—" : spec.formatScore(row.score)}</td>
      )}
      {cols.map((key) => (
        <td key={key} className="kr-table__num">
          {colText(spec, key, row.cols?.[key])}
        </td>
      ))}
      {spec.untimed === true ? null : <td className="kr-table__num">{formatPlayTime(row.ms)}</td>}
    </tr>
  );
}

/**
 * A caption of the score or of a column in the page's language: the game's English caption on an English page.
 *
 * @param spec - The game.
 * @param words - Captions of the page.
 * @param caption - The caption as stored (Russian for most games).
 * @returns The caption to show.
 */
function captionOf(spec: Readonly<ResultsGame>, words: Readonly<ResultsWords>, caption: string): string {
  return words.locale.startsWith("en") ? (spec.captionsEn?.[caption] ?? caption) : caption;
}

function colText(spec: Readonly<ResultsGame>, key: string, value: string | undefined): string {
  if (value === undefined) {
    return "";
  }
  return spec.formatCol === undefined ? value : spec.formatCol(key, value);
}

/**
 * Rows of a table of the day, with the player's own row pinned below when it is not on the page.
 *
 * @param props - The game, captions, day, rows and the player's row.
 * @returns The table.
 */
export function ResultsDayTable(props: TableProps): ReactElement {
  const { spec, words, day, rows, mine } = props;
  const pinned = mine !== null && !rows.some((row) => row.me) ? mine : null;
  const cols = tableColsOf(spec, pinned === null ? rows : [...rows, pinned]);
  return (
    <div className="kr-tablewrap" role="region" aria-label={words.title} tabIndex={0}>
      <table className="kr-table">
        <caption className="sr-only">{words.caption(day)}</caption>
        <thead>
          <tr className="pb-caption pb-muted">
            <th scope="col" className="kr-table__num">
              {words.place}
            </th>
            <th scope="col">{words.player}</th>
            {spec.scoreLabel === null ? null : (
              <th scope="col" className="kr-table__num">
                {captionOf(spec, words, spec.scoreLabel)}
              </th>
            )}
            {cols.map((key) => (
              <th key={key} scope="col" className="kr-table__num">
                {captionOf(spec, words, key)}
              </th>
            ))}
            {spec.untimed === true ? null : (
              <th scope="col" className="kr-table__num">
                {words.time}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <Row key={rowKey(row, index)} row={row} spec={spec} words={words} cols={cols} />
          ))}
          {pinned === null ? null : <Row row={pinned} spec={spec} words={words} cols={cols} />}
        </tbody>
      </table>
    </div>
  );
}

interface DayLinkProps {
  route: ResultsRoute;
  day: number | null;
  today: number;
  label: string;
  children: string;
}

function DayLink(props: DayLinkProps): ReactElement {
  const { route, day, today, label, children } = props;
  if (day === null) {
    return (
      <Button variant="icon" aria-label={label} disabled>
        <span aria-hidden="true">{children}</span>
      </Button>
    );
  }
  return (
    <Link
      className="pb-btn pb-btn--icon"
      to={route}
      search={day === today ? {} : { day }}
      aria-label={label}
    >
      <span aria-hidden="true">{children}</span>
    </Link>
  );
}

/** Props of {@link GameResults}. */
export interface GameResultsProps {
  /** Game id in this app (`src/lib/hub/games.ts`). */
  game: string;
  /** This page's address. */
  route: ResultsRoute;
  /** The game's address. */
  gameRoute: Exclude<GameRoute, "/kotoryb">;
  /** Day asked for in the address; today otherwise. */
  requestedDay: number | undefined;
}

/**
 * The table of the day of a game other than Которыб: every player's place, score, the game's extra columns and
 * time, with filters and a day switcher. Port of the originals' `routes/results/+page.svelte`.
 *
 * @param props - Game, addresses and the day asked for.
 * @returns The table page.
 */
export function GameResults(props: GameResultsProps): ReactElement {
  const { game, route, gameRoute, requestedDay } = props;
  const lang = useGameLang(game);
  const hub = localGame(hubGame(game), lang);
  const spec = RESULTS_GAMES.get(game);
  const words = WORDS.get(lang) ?? [...WORDS.values()][0];
  const account = useAccount();
  const [filter, setFilter] = useState<ResultsFilter>("all");
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(dayIndexSince(hub.anchor, Date.now()));
  }, [hub.anchor]);
  const day = today === null ? null : Math.max(0, Math.min(requestedDay ?? today, today));
  const finished = day !== null && entryOf(loadProgress(), game, day)?.finished === true;
  const record =
    spec === undefined || day === null || !finished ? null : readLegacyDay(spec.legacyId, day);
  const mineResult = spec === undefined || record === null ? null : dayResultOf(spec, record);
  const locked = day === today && !finished;
  const signedIn = account.user !== null;
  const active = filter === "friends" && !signedIn ? "all" : filter;
  const table = useResultsTable(
    spec?.legacyId ?? "",
    day ?? 0,
    active,
    mineResult,
    spec !== undefined && day !== null && !locked,
  );

  let body: ReactElement = <Loader label={words?.loading ?? ""} />;
  if (words !== undefined && spec !== undefined && today !== null && day !== null) {
    const pages = table.data?.pages ?? [];
    const first = pages[0] ?? null;
    const rows = pages.flatMap((page) => page?.rows ?? []);
    const filters = [...words.filters].filter(([id]) => signedIn || id !== "friends");
    const date = new Intl.DateTimeFormat(words.locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateSince(hub.anchor, day));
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
    body = (
      <>
        <div className="kr-daynav">
          <DayLink
            route={route}
            day={day > 0 ? day - 1 : null}
            today={today}
            label={words.previous}
          >
            ←
          </DayLink>
          <p className="kr-card__title" aria-live="polite">
            {words.day} {day} · {date}
          </p>
          <DayLink
            route={route}
            day={day < today ? day + 1 : null}
            today={today}
            label={words.next}
          >
            →
          </DayLink>
        </div>
        {locked ? (
          <div className="kr-card">
            <p className="pb-body">{words.locked}</p>
            <div className="kr-row">
              <Link className="pb-btn pb-btn--secondary kr-solid" to={gameRoute}>
                {words.play}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="pb-body">
              <Link className="kr-link" to={gameRoute} search={day === today ? {} : { day }}>
                {finished ? words.openDay : words.playDay}
              </Link>
            </p>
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
      <div className="pb-game pb-game--page pb-grain" style={cssVars({ "--pb-game": hub.color })}>
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">{hub.name}</p>
              <h1 className="pb-title">{words?.title}</h1>
            </div>
            <div className="kr-page__tools">
              <Link className="pb-btn pb-btn--secondary kr-solid" to={gameRoute}>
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
