import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";

import { useAccount, useAccountSynced } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { displayName } from "@/lib/account/client";
import { fetchProfile } from "@/lib/account/friends";
import type { ProfileReply } from "@/lib/account/friends";
import { collectPlayed, gameRows, HEAT_WEEKS, heatmap, overallStats } from "@/lib/account/my-stats";
import type { Heatmap, MyGameRow, PlayedDay } from "@/lib/account/my-stats";
import { profileGames } from "@/lib/account/profile-stats";
import { plural, shortDate } from "@/lib/account/words";
import { formatPlayTime } from "@/lib/game/timer";
import { hubGame, localGame } from "@/lib/hub/games";
import { EN_GAMES } from "@/lib/lang";
import type { Lang } from "@/lib/lang";

import { AccountPage } from "./AccountPage";
import { StatsTable } from "./ProfilePage";

interface Words {
  weekdays: ReadonlyArray<string>;
  releases: (count: number) => string;
  heatTotal: (weeks: number, releases: string) => string;
  heatLabel: (releases: string, weeks: number) => string;
  less: string;
  more: string;
  streak: (count: number) => string;
  gamesCaption: string;
  game: string;
  played: string;
  solved: string;
  typicalTime: string;
  streakHead: string;
  record: string;
  lastGame: string;
  total: string;
  inTables: string;
  hidden: string;
  settingsLink: string;
  noTableResults: string;
  tablesNote: string;
  summary: string;
  playedFigure: string;
  daysFigure: string;
  streakFigure: string;
  recordFigure: string;
  streakRule: string;
  activity: (weeks: number) => string;
  myGames: string;
  localNote: string;
  caption: string;
  title: string;
}

const WORDS: Record<Lang, Words> = {
  en: {
    activity: (weeks) => `Activity over ${String(weeks)} weeks`,
    caption: "Account",
    daysFigure: "days with games",
    game: "Game",
    gamesCaption: "My games",
    heatLabel: (releases, weeks) => `Activity heat map: ${releases} over ${String(weeks)} weeks`,
    heatTotal: (weeks, releases) => `Over ${String(weeks)} weeks: ${releases}`,
    hidden: "You are hidden from the day's tables, so there are no table averages. You can change this in ",
    inTables: "In the day's tables",
    lastGame: "Last played",
    less: "less",
    localNote: "These are results from this browser. Sign in to keep them on all your devices.",
    more: "more",
    myGames: "My games",
    noTableResults: "None of your results are in the day's tables yet.",
    played: "Played",
    playedFigure: "puzzles played",
    record: "Best",
    recordFigure: "best streak",
    releases: (count) => `${String(count)} ${count === 1 ? "puzzle" : "puzzles"}`,
    settingsLink: "settings",
    solved: "Solved",
    streak: (count) => (count === 0 ? "0" : `${String(count)} ${count === 1 ? "day" : "days"}`),
    streakFigure: "day streak",
    streakHead: "Streak",
    streakRule: "A streak day counts if that day's puzzle was finished on the same day or the next one.",
    summary: "Summary",
    tablesNote:
      "This is how friends see your statistics on your profile. Only results that reached the day's tables; time only for solved days.",
    title: "Statistics",
    total: "Total",
    typicalTime: "Typical time",
    weekdays: ["Mon", "", "Wed", "", "Fri", "", ""],
  },
  ru: {
    activity: (weeks) => `Активность за ${String(weeks)} недель`,
    caption: "Аккаунт",
    daysFigure: "дней в игре",
    game: "Игра",
    gamesCaption: "Мои игры",
    heatLabel: (releases, weeks) => `Тепловая карта активности: ${releases} за ${String(weeks)} недель`,
    heatTotal: (weeks, releases) => `За ${String(weeks)} недель: ${releases}`,
    hidden: "Вы скрыты из таблиц дня, поэтому средних по таблицам нет. Это меняется в ",
    inTables: "В таблицах дня",
    lastGame: "Последняя игра",
    less: "меньше",
    localNote: "Это результаты из этого браузера. Войдите, чтобы они сохранялись на всех устройствах.",
    more: "больше",
    myGames: "Мои игры",
    noTableResults: "В таблицах дня пока нет ваших результатов.",
    played: "Сыграно",
    playedFigure: "выпусков сыграно",
    record: "Рекорд",
    recordFigure: "рекорд серии",
    releases: (count) => `${String(count)} ${plural(count, "выпуск", "выпуска", "выпусков")}`,
    settingsLink: "настройках",
    solved: "Решено",
    streak: (count) => (count === 0 ? "0" : `${String(count)} ${plural(count, "день", "дня", "дней")}`),
    streakFigure: "дней подряд",
    streakHead: "Серия",
    streakRule: "День серии засчитывается, если головоломку этого дня закончили в тот же день или на следующий.",
    summary: "Сводка",
    tablesNote:
      "Так вашу статистику видят друзья в профиле. Только результаты, попавшие в таблицы дня; время только у решённых дней.",
    title: "Статистика",
    total: "Всего",
    typicalTime: "Обычное время",
    weekdays: ["Пн", "", "Ср", "", "Пт", "", ""],
  },
};

const LEVELS = [0, 1, 2, 3, 4];

function Figure(props: { value: string; label: string }): ReactElement {
  return (
    <div className="kr-stat">
      <dt className="pb-caption pb-muted">{props.label}</dt>
      <dd>{props.value}</dd>
    </div>
  );
}

function HeatGrid(props: { map: Heatmap }): ReactElement {
  const { map } = props;
  const [picked, setPicked] = useState<string | null>(null);
  const { lang } = useLang();
  const words = WORDS[lang];
  const total = words.heatTotal(HEAT_WEEKS, words.releases(map.total));
  return (
    <>
      <div className="kr-heatwrap">
        <div
          className="kr-heat"
          role="img"
          aria-label={words.heatLabel(words.releases(map.total), HEAT_WEEKS)}
          onMouseLeave={() => {
            setPicked(null);
          }}
        >
          {map.months.map((month) => (
            <span
              key={month.column}
              className="kr-heat__mon"
              style={{ gridColumn: `${String(month.column + 2)} / span 3` }}
            >
              {month.label}
            </span>
          ))}
          {words.weekdays.map((day, row) => (
            <span key={String(row)} className="kr-heat__dow" style={{ gridRow: row + 2 }}>
              {day}
            </span>
          ))}
          {map.weeks.flatMap((week, column) =>
            week.map((cell, row) => {
              const tip = `${shortDate(cell.date.getTime(), Date.now(), lang)}: ${words.releases(cell.count)}`;
              return (
                <span
                  key={`${String(column)}-${String(row)}`}
                  className="kr-heat__cell"
                  data-l={cell.future ? "future" : String(cell.level)}
                  data-today={cell.today ? "" : undefined}
                  title={cell.future ? undefined : tip}
                  style={{ gridColumn: column + 2, gridRow: row + 2 }}
                  onMouseOver={() => {
                    setPicked(cell.future ? null : tip);
                  }}
                  onClick={() => {
                    setPicked(cell.future ? null : tip);
                  }}
                />
              );
            }),
          )}
        </div>
      </div>
      <div className="kr-row kr-heat__foot">
        <span className="kr-meta" aria-live="polite">
          {picked ?? total}
        </span>
        <span className="kr-heat__legend kr-meta" aria-hidden="true">
          {words.less}
          {LEVELS.map((level) => (
            <span key={level} className="kr-heat__cell" data-l={String(level)} />
          ))}
          {words.more}
        </span>
      </div>
    </>
  );
}

function lastText(ms: number, lang: Lang): string {
  return ms === 0 ? "—" : shortDate(ms, Date.now(), lang);
}

function GamesTable(props: { rows: ReadonlyArray<MyGameRow> }): ReactElement {
  const { lang } = useLang();
  const words = WORDS[lang];
  const played = props.rows.filter((row) => row.played > 0);
  // A new player still sees every game with zeros; in English, only the English games.
  const fresh = lang === "en" ? props.rows.filter((row) => EN_GAMES.has(row.game.id)) : props.rows;
  const rows = played.length === 0 ? fresh : played;
  const total = rows.reduce(
    (sum, row) => ({
      current: Math.max(sum.current, row.current),
      last: Math.max(sum.last, row.last),
      max: Math.max(sum.max, row.max),
      played: sum.played + row.played,
      solved: sum.solved + row.solved,
    }),
    { current: 0, last: 0, max: 0, played: 0, solved: 0 },
  );
  return (
    <div className="kr-tablewrap">
      <table className="kr-table">
        <caption className="sr-only">{words.gamesCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{words.game}</th>
            <th scope="col" className="kr-table__num">
              {words.played}
            </th>
            <th scope="col" className="kr-table__num">
              {words.solved}
            </th>
            <th scope="col" className="kr-table__num">
              {words.typicalTime}
            </th>
            <th scope="col" className="kr-table__num">
              {words.streakHead}
            </th>
            <th scope="col" className="kr-table__num">
              {words.record}
            </th>
            <th scope="col">{words.lastGame}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.game.id}>
              <th scope="row" className="kr-table__name">
                {row.game.route === null ? (
                  localGame(row.game, lang).name
                ) : (
                  <Link className="kr-link" to={row.game.route}>
                    {localGame(row.game, lang).name}
                  </Link>
                )}
              </th>
              <td className="kr-table__num">{row.played}</td>
              <td className="kr-table__num">{row.solved}</td>
              <td className="kr-table__num">{row.medianMs === null ? "—" : formatPlayTime(row.medianMs)}</td>
              <td className="kr-table__num">{words.streak(row.current)}</td>
              <td className="kr-table__num">{row.max}</td>
              <td>{lastText(row.last, lang)}</td>
            </tr>
          ))}
          <tr className="kr-table__me">
            <th scope="row" className="kr-table__name">
              {words.total}
            </th>
            <td className="kr-table__num">{total.played}</td>
            <td className="kr-table__num">{total.solved}</td>
            <td className="kr-table__num" />
            <td className="kr-table__num">{words.streak(total.current)}</td>
            <td className="kr-table__num">{total.max}</td>
            <td>{lastText(total.last, lang)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function ServerStats(props: { reply: ProfileReply | null; name: string }): ReactElement | null {
  const { reply, name } = props;
  const { lang } = useLang();
  const words = WORDS[lang];
  if (reply === null || reply.kind === "signed-out" || reply.kind === "failed") {
    return null;
  }
  if (reply.kind === "not-found") {
    return (
      <section className="kr-card">
        <h2 className="kr-card__title">{words.inTables}</h2>
        <p className="pb-body">
          {words.hidden}
          <Link className="kr-link" to="/u/settings">
            {words.settingsLink}
          </Link>
          .
        </p>
      </section>
    );
  }
  const games = profileGames(reply.profile.stats, null);
  return (
    <section className="kr-stack" aria-labelledby="server-stats-title">
      <h2 id="server-stats-title" className="kr-card__title">
        {words.inTables}
      </h2>
      {games.length === 0 ? (
        <p className="pb-body">{words.noTableResults}</p>
      ) : (
        <ul className="kr-hub__grid kr-profile-games">
          {games.map((item) => (
            <li key={item.game.id} className="kr-card">
              <h3 className="kr-card__title">{localGame(hubGame(item.game.id), lang).name}</h3>
              <StatsTable item={item} name={name} />
            </li>
          ))}
        </ul>
      )}
      <p className="pb-body pb-muted">{words.tablesNote}</p>
    </section>
  );
}

/**
 * The player's own statistics: summary tiles, the activity map of the last 16 weeks and the per-game table from the
 * days kept in this browser (filled by the account sync), plus the averages of the results tables, as friends see
 * them on the profile. The local part works signed out too.
 *
 * @returns The page.
 */
export function MyStatsPage(): ReactElement {
  const account = useAccount();
  const { lang } = useLang();
  const words = WORDS[lang];
  const [accountOpen, setAccountOpen] = useState(false);
  const [days, setDays] = useState<Array<PlayedDay> | null>(null);
  const [now, setNow] = useState(0);
  const [reply, setReply] = useState<ProfileReply | null>(null);
  const { publicId } = account;

  const read = useCallback((): void => {
    setNow(Date.now());
    setDays(collectPlayed());
  }, []);
  useEffect(read, [read]);
  useAccountSynced(read);

  useEffect(() => {
    let live = true;
    void (async (): Promise<void> => {
      const next = publicId === null ? null : await fetchProfile(publicId);
      if (live) {
        setReply(next);
      }
    })();
    return (): void => {
      live = false;
    };
  }, [publicId]);

  let body: ReactElement | null = null;
  if (days !== null) {
    const overall = overallStats(days, now);
    body = (
      <>
        <section className="kr-card" aria-labelledby="summary-title">
          <h2 id="summary-title" className="kr-card__title">
            {words.summary}
          </h2>
          <dl className="kr-stats kr-stats--wide">
            <Figure value={String(overall.played)} label={words.playedFigure} />
            <Figure value={String(overall.days)} label={words.daysFigure} />
            <Figure value={String(overall.current)} label={words.streakFigure} />
            <Figure value={String(overall.max)} label={words.recordFigure} />
          </dl>
          <p className="kr-meta">{words.streakRule}</p>
        </section>
        <section className="kr-card" aria-labelledby="heat-title">
          <h2 id="heat-title" className="kr-card__title">
            {words.activity(HEAT_WEEKS)}
          </h2>
          <HeatGrid map={heatmap(days, now, lang)} />
        </section>
        <section className="kr-card" aria-labelledby="games-title">
          <h2 id="games-title" className="kr-card__title">
            {words.myGames}
          </h2>
          <GamesTable rows={gameRows(days, now)} />
        </section>
        {account.user === null ? (
          <p className="pb-body pb-muted">{words.localNote}</p>
        ) : (
          <ServerStats reply={reply} name={displayName(account, lang)} />
        )}
      </>
    );
  }

  return (
    <AccountPage caption={words.caption} title={words.title} accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
