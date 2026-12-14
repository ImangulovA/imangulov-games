import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { NEWS } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import { HUB_GAMES } from "@/lib/hub/games";
import { cssVars } from "@/design-system/reading-room/css-vars";

const TITLE = "Что нового · Игры дня";
const DESCRIPTION = "Что поменялось в ежедневных играх Амаля Имангулова, день за днём.";

const dayFormat = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", timeZone: "UTC" });
const yearFormat = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", timeZone: "UTC", year: "numeric" });
/** Year the changelog started: days of later years show their year. */
const FIRST_YEAR = "2026";

/**
 * Heading of a day: «14 декабря», with the year once the list spans years.
 *
 * @param date - `YYYY-MM-DD`.
 * @returns The heading text.
 */
function dayTitle(date: string): string {
  const at = new Date(`${date}T12:00:00Z`);
  return date.startsWith(FIRST_YEAR) ? dayFormat.format(at) : yearFormat.format(at);
}

/**
 * Groups changelog items by day.
 *
 * @param items - The items, newest first.
 * @returns Days, newest first; items keep the list order within a day.
 */
function byDay(items: ReadonlyArray<NewsItem>): Array<{ date: string; items: Array<NewsItem> }> {
  const days = new Map<string, Array<NewsItem>>();
  for (const item of items) {
    days.set(item.date, [...(days.get(item.date) ?? []), item]);
  }
  return [...days.entries()]
    .toSorted(([a], [b]) => b.localeCompare(a))
    .map(([date, list]) => ({ date, items: list }));
}

function GameTags({ games }: Readonly<{ games: ReadonlyArray<string> }>): ReactElement {
  if (games.length === 0) {
    return <span className="kr-devlog__tag">Весь сайт</span>;
  }
  return (
    <>
      {games.map((id) => {
        const game = HUB_GAMES.find((each) => each.id === id);
        if (game === undefined) {
          return null;
        }
        const style = cssVars({ "--kr-devlog-color": game.color });
        return game.route === null ? (
          <span key={id} className="kr-devlog__tag" style={style}>
            {game.name}
          </span>
        ) : (
          <Link key={id} className="kr-devlog__tag" style={style} to={game.route}>
            {game.name}
          </Link>
        );
      })}
    </>
  );
}

function DevlogPage(): ReactElement {
  return (
    <div className="pb-root kr-hub">
      <header className="kr-hub__top kr-answer">
        <Link className="kr-link" to="/">
          ← Все игры
        </Link>
        <h1 className="pb-title">Что нового</h1>
      </header>
      <main className="kr-hub__main kr-devlog">
        {byDay(NEWS).map(({ date, items }) => (
          <section key={date} className="kr-devlog__day" aria-labelledby={`day-${date}`}>
            <h2 id={`day-${date}`} className="kr-devlog__date">
              <time dateTime={date}>{dayTitle(date)}</time>
            </h2>
            <ul className="kr-devlog__list">
              {items.map((item) => (
                <li key={item.id} className="kr-devlog__item">
                  <div className="kr-devlog__tags">
                    <GameTags games={item.games} />
                  </div>
                  <p className="pb-body">{item.text}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <footer className="kr-hub__foot pb-body">Делает Амаль Имангулов</footer>
    </div>
  );
}

export const Route = createFileRoute("/devlog")({
  component: DevlogPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
