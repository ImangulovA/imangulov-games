import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";

import { Avatar } from "@/components/account/Avatar";
import { Button } from "@/design-system/reading-room/Button";
import { cx } from "@/design-system/reading-room/cx";
import { useAccount } from "@/hooks/use-account";
import { usePlayer } from "@/hooks/use-player";
import { useResultsTable } from "@/hooks/use-results";
import { currentDay, FIRST_DAY, formatDay, resolveDay } from "@/lib/game/calendar";
import { kotorybDayResult, rowCatch } from "@/lib/game/others";
import { formatPoints, isFinished, recordOf } from "@/lib/game/player";
import { KOTORYB_LEGACY_ID } from "@/lib/legacy/kotoryb";
import { rowName } from "@/lib/results/client";
import type { ResultRow, ResultsFilter } from "@/lib/results/client";

import { PageLoading, PageScreen } from "./PageScreen";

const FILTERS: ReadonlyArray<{ id: ResultsFilter; label: string }> = [
  { id: "all", label: "Все" },
  { id: "friends", label: "Друзья" },
  { id: "users", label: "Вошедшие" },
  { id: "anon", label: "Анонимы" },
];

function Row({ row }: { row: ResultRow }): ReactElement {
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
            rowName(row)
          ) : (
            <Link className="kr-link" to="/u/$pid" params={{ pid: row.pid }}>
              {rowName(row)}
            </Link>
          )}
        </span>
        {row.me ? <span className="kr-badge kr-badge--win">Вы</span> : null}
        {row.archive ? <span className="kr-badge">из архива</span> : null}
      </th>
      <td className="kr-table__num">{row.score === null ? "—" : formatPoints(row.score)}</td>
      <td className="kr-table__catch">{rowCatch(row)}</td>
    </tr>
  );
}

function DayLink(props: {
  day: number | null;
  today: number;
  label: string;
  children: string;
}): ReactElement {
  const { day, today, label, children } = props;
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
      to="/kotoryb/results"
      search={day === today ? {} : { day }}
      aria-label={label}
    >
      <span aria-hidden="true">{children}</span>
    </Link>
  );
}

function rowKey(row: Readonly<ResultRow>, index: number): string {
  return `${row.tag}-${String(row.place ?? "x")}-${String(index)}`;
}

function TableBody(props: {
  day: number;
  loading: boolean;
  failed: boolean;
  players: number;
  total: number;
  filtered: boolean;
  rows: ReadonlyArray<ResultRow>;
  mine: ResultRow | null;
  more: (() => void) | null;
}): ReactElement {
  const { day, loading, failed, players, total, filtered, rows, mine, more } = props;
  if (loading) {
    return (
      <p className="pb-body pb-muted" role="status">
        Загружаю таблицу…
      </p>
    );
  }
  if (failed) {
    return (
      <p className="pb-body" role="status">
        Таблица сейчас недоступна. Попробуйте позже.
      </p>
    );
  }
  const pinned = mine !== null && !rows.some((row) => row.me) ? mine : null;
  return (
    <>
      <p className="pb-body pb-muted" role="status">
        Игроков: {players}
        {filtered ? ` · показано: ${String(total)}` : ""}
      </p>
      {rows.length === 0 ? (
        <p className="pb-body">Здесь пока пусто.</p>
      ) : (
        <div className="kr-tablewrap" role="region" aria-label="Таблица дня" tabIndex={0}>
          <table className="kr-table">
            <caption className="sr-only">
              Результаты игроков за день {day}: место, игрок, баллы и улов по статьям
            </caption>
            <thead>
              <tr className="pb-caption pb-muted">
                <th scope="col" className="kr-table__num">
                  Место
                </th>
                <th scope="col">Игрок</th>
                <th scope="col" className="kr-table__num">
                  Баллы
                </th>
                <th scope="col">Улов</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <Row key={rowKey(row, index)} row={row} />
              ))}
              {pinned === null ? null : <Row row={pinned} />}
            </tbody>
          </table>
        </div>
      )}
      {more === null ? null : (
        <div className="kr-row">
          <Button variant="secondary" className="kr-solid" onClick={more}>
            Показать ещё
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * The table of the day: every player's points and catch, with filters and a day switcher.
 *
 * @param props - The day asked for in the address, if any; today's day otherwise.
 * @returns The table page.
 */
export function ResultsPage(props: { requestedDay: number | undefined }): ReactElement {
  const store = usePlayer();
  const account = useAccount();
  const { player, now } = store;
  const [filter, setFilter] = useState<ResultsFilter>("all");
  const today = now === null ? null : currentDay(now);
  const day = now === null ? null : resolveDay(props.requestedDay, now);
  const record = player === null || day === null ? null : recordOf(player, day);
  const finished = record !== null && isFinished(record);
  const locked = day === today && !finished;
  const signedIn = account.user !== null;
  const active = filter === "friends" && !signedIn ? "all" : filter;
  const table = useResultsTable(
    KOTORYB_LEGACY_ID,
    day ?? 0,
    active,
    finished ? kotorybDayResult(record) : null,
    day !== null && !locked,
  );
  if (player === null || now === null || today === null || day === null) {
    return (
      <PageScreen title="Таблица дня">
        <PageLoading />
      </PageScreen>
    );
  }
  const pages = table.data?.pages ?? [];
  const first = pages[0] ?? null;
  const rows = pages.flatMap((page) => page?.rows ?? []);
  const mine = first?.me ?? null;
  const filters = signedIn ? FILTERS : FILTERS.filter((item) => item.id !== "friends");

  return (
    <PageScreen title="Таблица дня">
      <div className="kr-daynav">
        <DayLink day={day > FIRST_DAY ? day - 1 : null} today={today} label="Предыдущий день">
          ←
        </DayLink>
        <p className="kr-card__title" aria-live="polite">
          День {day} · {formatDay(day)}
        </p>
        <DayLink day={day < today ? day + 1 : null} today={today} label="Следующий день">
          →
        </DayLink>
      </div>
      {locked ? (
        <div className="kr-card">
          <p className="pb-body">Таблица сегодняшнего выпуска откроется, когда вы его доиграете.</p>
          <div className="kr-row">
            <Link className="pb-btn pb-btn--secondary kr-solid" to="/kotoryb">
              Играть
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="pb-body">
            <Link className="kr-link" to="/kotoryb" search={day === today ? {} : { day }}>
              {finished ? "Открыть этот день" : "Играть этот день"}
            </Link>
          </p>
          <div className="pb-chip-group" role="group" aria-label="Кого показывать">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pb-chip kr-chip-filter"
                aria-pressed={active === item.id}
                onClick={() => {
                  setFilter(item.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <TableBody
            day={day}
            loading={table.loading}
            failed={table.failed}
            players={first?.players ?? 0}
            total={first?.total ?? 0}
            filtered={active !== "all"}
            rows={rows}
            mine={mine}
            more={table.more}
          />
          <p className="kr-demo pb-body">«Улов»: 🐱 угадано, 😼 ½ балла, 🐠 мимо.</p>
        </>
      )}
    </PageScreen>
  );
}
