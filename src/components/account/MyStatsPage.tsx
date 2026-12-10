import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";

import { useAccount, useAccountSynced } from "@/hooks/use-account";
import { displayName } from "@/lib/account/client";
import { fetchProfile } from "@/lib/account/friends";
import type { ProfileReply } from "@/lib/account/friends";
import { collectPlayed, gameRows, HEAT_WEEKS, heatmap, overallStats } from "@/lib/account/my-stats";
import type { Heatmap, MyGameRow, PlayedDay } from "@/lib/account/my-stats";
import { profileGames } from "@/lib/account/profile-stats";
import { plural, shortDate } from "@/lib/account/words";
import { formatPlayTime } from "@/lib/game/timer";

import { AccountPage } from "./AccountPage";
import { StatsTable } from "./ProfilePage";

const WEEKDAYS = ["Пн", "", "Ср", "", "Пт", "", ""];
const LEVELS = [0, 1, 2, 3, 4];

function releases(count: number): string {
  return `${String(count)} ${plural(count, "выпуск", "выпуска", "выпусков")}`;
}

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
  const total = `За ${String(HEAT_WEEKS)} недель: ${releases(map.total)}`;
  return (
    <>
      <div className="kr-heatwrap">
        <div
          className="kr-heat"
          role="img"
          aria-label={`Тепловая карта активности: ${releases(map.total)} за ${String(HEAT_WEEKS)} недель`}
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
          {WEEKDAYS.map((day, row) => (
            <span key={String(row)} className="kr-heat__dow" style={{ gridRow: row + 2 }}>
              {day}
            </span>
          ))}
          {map.weeks.flatMap((week, column) =>
            week.map((cell, row) => {
              const tip = `${shortDate(cell.date.getTime())}: ${releases(cell.count)}`;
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
          меньше
          {LEVELS.map((level) => (
            <span key={level} className="kr-heat__cell" data-l={String(level)} />
          ))}
          больше
        </span>
      </div>
    </>
  );
}

function streakText(count: number): string {
  return count === 0 ? "0" : `${String(count)} ${plural(count, "день", "дня", "дней")}`;
}

function lastText(ms: number): string {
  return ms === 0 ? "—" : shortDate(ms);
}

function GamesTable(props: { rows: ReadonlyArray<MyGameRow> }): ReactElement {
  const played = props.rows.filter((row) => row.played > 0);
  // A new player still sees every game with zeros.
  const rows = played.length === 0 ? props.rows : played;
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
        <caption className="sr-only">Мои игры</caption>
        <thead>
          <tr>
            <th scope="col">Игра</th>
            <th scope="col" className="kr-table__num">
              Сыграно
            </th>
            <th scope="col" className="kr-table__num">
              Решено
            </th>
            <th scope="col" className="kr-table__num">
              Обычное время
            </th>
            <th scope="col" className="kr-table__num">
              Серия
            </th>
            <th scope="col" className="kr-table__num">
              Рекорд
            </th>
            <th scope="col">Последняя игра</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.game.id}>
              <th scope="row" className="kr-table__name">
                {row.game.route === null ? (
                  row.game.name
                ) : (
                  <Link className="kr-link" to={row.game.route}>
                    {row.game.name}
                  </Link>
                )}
              </th>
              <td className="kr-table__num">{row.played}</td>
              <td className="kr-table__num">{row.solved}</td>
              <td className="kr-table__num">{row.medianMs === null ? "—" : formatPlayTime(row.medianMs)}</td>
              <td className="kr-table__num">{streakText(row.current)}</td>
              <td className="kr-table__num">{row.max}</td>
              <td>{lastText(row.last)}</td>
            </tr>
          ))}
          <tr className="kr-table__me">
            <th scope="row" className="kr-table__name">
              Всего
            </th>
            <td className="kr-table__num">{total.played}</td>
            <td className="kr-table__num">{total.solved}</td>
            <td className="kr-table__num" />
            <td className="kr-table__num">{streakText(total.current)}</td>
            <td className="kr-table__num">{total.max}</td>
            <td>{lastText(total.last)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function ServerStats(props: { reply: ProfileReply | null; name: string }): ReactElement | null {
  const { reply, name } = props;
  if (reply === null || reply.kind === "signed-out" || reply.kind === "failed") {
    return null;
  }
  if (reply.kind === "not-found") {
    return (
      <section className="kr-card">
        <h2 className="kr-card__title">В таблицах дня</h2>
        <p className="pb-body">
          {"Вы скрыты из таблиц дня, поэтому средних по таблицам нет. Это меняется в "}
          <Link className="kr-link" to="/u/settings">
            настройках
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
        В таблицах дня
      </h2>
      {games.length === 0 ? (
        <p className="pb-body">В таблицах дня пока нет ваших результатов.</p>
      ) : (
        <ul className="kr-hub__grid kr-profile-games">
          {games.map((item) => (
            <li key={item.game.id} className="kr-card">
              <h3 className="kr-card__title">{item.game.name}</h3>
              <StatsTable item={item} name={name} />
            </li>
          ))}
        </ul>
      )}
      <p className="pb-body pb-muted">
        Так вашу статистику видят друзья в профиле. Только результаты, попавшие в таблицы дня; время только у решённых
        дней.
      </p>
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
            Сводка
          </h2>
          <dl className="kr-stats kr-stats--wide">
            <Figure value={String(overall.played)} label="выпусков сыграно" />
            <Figure value={String(overall.days)} label="дней в игре" />
            <Figure value={String(overall.current)} label="дней подряд" />
            <Figure value={String(overall.max)} label="рекорд серии" />
          </dl>
          <p className="kr-meta">
            День серии засчитывается, если головоломку этого дня закончили в тот же день или на следующий.
          </p>
        </section>
        <section className="kr-card" aria-labelledby="heat-title">
          <h2 id="heat-title" className="kr-card__title">
            {`Активность за ${String(HEAT_WEEKS)} недель`}
          </h2>
          <HeatGrid map={heatmap(days, now)} />
        </section>
        <section className="kr-card" aria-labelledby="games-title">
          <h2 id="games-title" className="kr-card__title">
            Мои игры
          </h2>
          <GamesTable rows={gameRows(days, now)} />
        </section>
        {account.user === null ? (
          <p className="pb-body pb-muted">
            Это результаты из этого браузера. Войдите, чтобы они сохранялись на всех устройствах.
          </p>
        ) : (
          <ServerStats reply={reply} name={displayName(account)} />
        )}
      </>
    );
  }

  return (
    <AccountPage caption="Аккаунт" title="Статистика" accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
