import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { useLang } from "@/hooks/use-lang";
import { newsIn, newsLink, newsText } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import { HUB_GAMES, localGame } from "@/lib/hub/games";
import { pageText } from "@/lib/lang";
import type { Lang } from "@/lib/lang";
import { cssVars } from "@/design-system/reading-room/css-vars";

const RU_TEXT = {
  description: "Что поменялось в ежедневных играх Амаля Имангулова, день за днём.",
  title: "Что нового · Игры дня",
};
const EN_TEXT = {
  description: "What changed in Amal Imangulov's daily games, day by day.",
  title: "What's new · Daily games",
};

const WORDS = {
  en: {
    back: "← All games",
    madeBy: "Made by Amal Imangulov",
    site: "Whole site",
    title: "What's new",
  },
  ru: {
    back: "← Все игры",
    madeBy: "Делает Амаль Имангулов",
    site: "Весь сайт",
    title: "Что нового",
  },
};

const DAY_PARTS: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", timeZone: "UTC" };
const dayFormat = {
  en: new Intl.DateTimeFormat("en-GB", DAY_PARTS),
  ru: new Intl.DateTimeFormat("ru", DAY_PARTS),
};
const yearFormat = {
  en: new Intl.DateTimeFormat("en-GB", { ...DAY_PARTS, year: "numeric" }),
  ru: new Intl.DateTimeFormat("ru", { ...DAY_PARTS, year: "numeric" }),
};
/** Year the changelog started: days of later years show their year. */
const FIRST_YEAR = "2026";

/**
 * Heading of a day: «14 декабря» / "14 December", with the year once the list spans years.
 *
 * @param date - `YYYY-MM-DD`.
 * @param lang - Language of the page.
 * @returns The heading text.
 */
function dayTitle(date: string, lang: Lang): string {
  const at = new Date(`${date}T12:00:00Z`);
  return date.startsWith(FIRST_YEAR) ? dayFormat[lang].format(at) : yearFormat[lang].format(at);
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

function GameTags({
  games,
  lang,
}: Readonly<{ games: ReadonlyArray<string>; lang: Lang }>): ReactElement {
  if (games.length === 0) {
    return <span className="kr-devlog__tag">{WORDS[lang].site}</span>;
  }
  return (
    <>
      {games.map((id) => {
        const found = HUB_GAMES.find((each) => each.id === id);
        if (found === undefined) {
          return null;
        }
        const game = localGame(found, lang);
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

function NewsMore({ item, lang }: Readonly<{ item: NewsItem; lang: Lang }>): ReactElement | null {
  const link = newsLink(item, lang);
  return link === null ? null : (
    <p className="pb-body">
      <a className="kr-link" href={link.href}>
        {link.label}
      </a>
    </p>
  );
}

function DevlogPage(): ReactElement {
  const { lang } = useLang();
  const words = WORDS[lang];
  return (
    <div className="pb-root kr-hub" lang={lang}>
      <header className="kr-hub__top kr-answer">
        <Link className="kr-link" to="/">
          {words.back}
        </Link>
        <h1 className="pb-title">{words.title}</h1>
      </header>
      <main className="kr-hub__main kr-devlog">
        {byDay(newsIn(lang)).map(({ date, items }) => (
          <section key={date} className="kr-devlog__day" aria-labelledby={`day-${date}`}>
            <h2 id={`day-${date}`} className="kr-devlog__date">
              <time dateTime={date}>{dayTitle(date, lang)}</time>
            </h2>
            <ul className="kr-devlog__list">
              {items.map((item) => (
                <li key={item.id} className="kr-devlog__item">
                  <div className="kr-devlog__tags">
                    <GameTags games={item.games} lang={lang} />
                  </div>
                  <p className="pb-body">{newsText(item, lang)}</p>
                  <NewsMore item={item} lang={lang} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <footer className="kr-hub__foot pb-body">{words.madeBy}</footer>
    </div>
  );
}

export const Route = createFileRoute("/devlog")({
  component: DevlogPage,
  head: ({ match }) => {
    const text = pageText(match.context.storedLang, RU_TEXT, EN_TEXT);
    return {
      meta: [
        { title: text.title },
        { name: "description", content: text.description },
        { property: "og:title", content: text.title },
        { property: "og:description", content: text.description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
});
