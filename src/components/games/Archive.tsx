import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";
import { archiveMonths, dateSince } from "@/lib/game/calendar";
import { entryOf } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";
import type { GameRoute, HubGame } from "@/lib/hub/games";

/** Words of the archive. */
export interface ArchiveWords {
  /** Language tag, for month and weekday names. */
  lang: string;
  /** Link to the day before the one on screen. */
  previous: string;
  /** Link to the day after the one on screen. */
  following: string;
  /** Word before a day number in a link's accessible name. */
  day: string;
  /** Accessible note of a finished day. */
  done: string;
  /** Accessible note of a started day. */
  started: string;
  /** Accessible note of a day after today (open only to the site owner). */
  future: string;
}

export interface ArchiveProps {
  /** The game: its id for the saved progress and its day 0. */
  game: Pick<HubGame, "anchor" | "id">;
  /** Its address here; the purgatory's «Кто хочет стать криллионером?» is not a hub game. */
  route: GameRoute | "/purgatory/krillioner";
  /** Day on screen. */
  day: number;
  /** Today's day index. */
  today: number;
  /** Last day that opens: today, or later for the site owner (`src/lib/games/day-ranges.ts`). */
  last: number;
  /** Saved progress, for the colour of each day. */
  progress: Progress;
  /** Days coloured as finished although not finished: taken by score (`useTakenDays`). */
  taken?: ReadonlySet<number>;
  /** Words. */
  words: ArchiveWords;
  /** Whether to show links to the days next to the one on screen; true when left out. */
  neighbours?: boolean;
  /** Called when a day is chosen. */
  onPick?: () => void;
}

const WEEKDAYS = 7;
/* 5 January 2026 is a Monday. */
const MONDAY = { day: 5, month: 0, year: 2026 };

/**
 * The archive of a game: every day as a calendar, plus the days next to the one on screen.
 * Colour tells finished (or taken) and started days apart.
 *
 * @param props - Game, days and progress.
 * @returns The archive.
 */
export function Archive(props: ArchiveProps): ReactElement {
  const { game, route, day, today, last, progress, words, onPick } = props;
  const monthName = new Intl.DateTimeFormat(words.lang, { month: "long", year: "numeric" });
  const weekday = new Intl.DateTimeFormat(words.lang, { weekday: "short" });
  const full = new Intl.DateTimeFormat(words.lang, { day: "numeric", month: "long" });
  const names = Array.from({ length: WEEKDAYS }, (_, index) =>
    weekday.format(dateSince(MONDAY, index)),
  );
  return (
    <div className="kr-archive">
      {props.neighbours === false ? null : (
        <div className="kr-row">
          {day > 0 ? (
            <Link
              className="pb-btn pb-btn--ghost"
              to={route}
              search={{ day: day - 1 }}
              onClick={onPick}
            >
              {words.previous}
            </Link>
          ) : null}
          {day < last ? (
            <Link
              className="pb-btn pb-btn--ghost"
              to={route}
              search={{ day: day + 1 }}
              onClick={onPick}
            >
              {words.following}
            </Link>
          ) : null}
        </div>
      )}
      {archiveMonths(game.anchor, last).map((month) => (
        <section key={month.first.getTime()} className="kr-archive__month">
          <h3 className="pb-caption pb-muted">{monthName.format(month.first)}</h3>
          <div className="kr-archive__grid">
            {names.map((name) => (
              <span key={name} className="kr-archive__weekday" aria-hidden="true">
                {name}
              </span>
            ))}
            {month.weeks.flatMap((week, row) =>
              week.map((cell, column) => {
                const key = `${String(row)}-${String(column)}`;
                if (cell === null) {
                  return <span key={key} />;
                }
                const entry = entryOf(progress, game.id, cell.index);
                const finished = entry?.finished === true || props.taken?.has(cell.index) === true;
                const started = entry !== null && !finished;
                const future = cell.index > today;
                let note = future ? `, ${words.future}` : "";
                if (finished) {
                  note += `, ${words.done}`;
                } else if (started) {
                  note += `, ${words.started}`;
                }
                return (
                  <Link
                    key={key}
                    className={cx(
                      "kr-archive__day",
                      finished && "kr-archive__day--done",
                      started && "kr-archive__day--started",
                      cell.index === today && "kr-archive__day--today",
                      future && "kr-archive__day--future",
                    )}
                    to={route}
                    search={{ day: cell.index }}
                    aria-current={cell.index === day ? "page" : undefined}
                    aria-label={`${words.day} ${String(cell.index)}, ${full.format(dateSince(game.anchor, cell.index))}${note}`}
                    onClick={onPick}
                  >
                    {cell.date}
                  </Link>
                );
              }),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
