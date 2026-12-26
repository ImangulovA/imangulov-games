import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { dateSince } from "@/lib/game/calendar";
import { dayRangeOf } from "@/lib/games/day-ranges";
import { RETIRED_GAMES } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";

const TITLE = "Архив игр · Игры дня";
const DESCRIPTION = "Игры Амаля Имангулова, которые он больше не поддерживает: прошлые выпуски остаются открытыми.";

const lastDayFormat = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" });

/**
 * When a retired game's prepared days run out.
 *
 * @param game - The game.
 * @returns «28 марта 2027 г.», or null when the game's days are unknown.
 */
function lastDayOf(game: Readonly<HubGame>): string | null {
  const range = dayRangeOf(game.id);
  return range === null ? null : lastDayFormat.format(dateSince(game.anchor, range.last));
}

/**
 * One retired game, in the hub card's look: name, line, what still opens, Play and Archive.
 *
 * @param props - The game.
 * @param props.game - The game.
 * @returns The card.
 */
function RetiredCard(props: { game: HubGame }): ReactElement | null {
  const { game } = props;
  if (game.route === null) {
    return null;
  }
  const titleId = `retired-${game.id}`;
  const last = lastDayOf(game);
  return (
    <li className="kr-gamecard pb-grain" style={cssVars({ "--pb-game": game.color })}>
      <div className="kr-gamecard__head">
        <div className="kr-answer">
          <h2 id={titleId} className="kr-card__title">
            {game.name}
          </h2>
          <p className="pb-body">{game.tagline}</p>
        </div>
        <img
          className="pb-illustration pb-illustration--sm pb-illustration--none"
          src={game.illustration}
          alt=""
          height={64}
          loading="lazy"
        />
      </div>
      <p className="pb-body">
        <span className="kr-badge">Больше не поддерживается</span>
      </p>
      <p className="pb-body">
        {last === null
          ? "Все прошлые выпуски открыты."
          : `Все прошлые выпуски открыты. Выпуски, которые алгоритм уже подготовил, выходят по одному в день до ${last}, но я их больше не проверяю.`}
      </p>
      <div className="kr-row">
        <Link className="pb-btn pb-btn--secondary kr-solid kr-bubbles" to={game.route} aria-describedby={titleId}>
          Играть
        </Link>
        <a className="pb-btn pb-btn--ghost" href={`${game.route}/${game.archive}`} aria-describedby={titleId}>
          Все выпуски
        </a>
      </div>
    </li>
  );
}

/**
 * /retired: games the author no longer looks after. Russian only: no retired game has an English interface.
 *
 * @returns The page.
 */
function RetiredPage(): ReactElement {
  return (
    <div className="pb-root" lang="ru">
      <div className="kr-hub">
        <header className="kr-hub__top">
          <div className="kr-answer">
            <Link className="kr-link" to="/">
              ← Все игры
            </Link>
            <h1 className="pb-title">Архив игр</h1>
          </div>
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          <p className="pb-body kr-lead">
            Игры, которые я больше не поддерживаю. В них по-прежнему можно играть, прогресс и статистика сохраняются.
          </p>
          <ul className="kr-hub__grid">
            {RETIRED_GAMES.map((game) => (
              <RetiredCard key={game.id} game={game} />
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/retired")({
  component: RetiredPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
});
