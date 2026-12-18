import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { PURGATORY_GAMES, purgatoryMascot, purgatoryPath, solvedCount } from "@/lib/hub/purgatory";
import type { PurgatoryGame } from "@/lib/hub/purgatory";

const TITLE = "Чистилище — Игры дня";

/**
 * Reads how many puzzles of each prototype this browser solved; empty until the page runs in the browser.
 *
 * @returns Solved counts by game id.
 */
function useSolved(): Record<string, number> {
  const [solved, setSolved] = useState<Record<string, number>>({});
  useEffect(() => {
    const read = (): void => {
      setSolved(
        Object.fromEntries(
          PURGATORY_GAMES.map((game) => [game.id, solvedCount(localStorage.getItem(game.solvedKey))]),
        ),
      );
    };
    read();
    window.addEventListener("focus", read);
    return (): void => {
      window.removeEventListener("focus", read);
    };
  }, []);
  return solved;
}

/**
 * One prototype, in the hub card's look: name, line, mascot, how many puzzles are solved and the Play button.
 * Prototypes are static pages, so the links are plain ones that load the page.
 *
 * @param props - The game and the solved count.
 * @param props.game - The game.
 * @param props.solved - Puzzles solved in this browser.
 * @returns The card.
 */
function PurgatoryCard(props: { game: PurgatoryGame; solved: number }): ReactElement {
  const { game, solved } = props;
  const titleId = `purgatory-${game.id}`;
  const href = purgatoryPath(game);
  const done = solved >= game.total;
  return (
    <li
      className="kr-gamecard kr-gamecard--link pb-grain"
      style={cssVars({ "--pb-game": game.color })}
      onClick={() => {
        window.location.assign(href);
      }}
    >
      <div className="kr-gamecard__head">
        <div className="kr-answer">
          <h2 id={titleId} className="kr-card__title">
            {game.name}
          </h2>
          <p className="pb-body">{game.tagline}</p>
        </div>
        <img
          className="pb-illustration pb-illustration--sm pb-illustration--none"
          src={purgatoryMascot(game, "good")}
          alt=""
          height={64}
          loading="lazy"
        />
      </div>
      <p className="pb-body">
        <span className={cx("kr-badge", done && "kr-badge--win")}>
          {solved === 0 ? "Ещё не решали" : `Решено ${String(solved)} из ${String(game.total)}`}
        </span>
      </p>
      <p className="pb-body">
        {String(game.total)} головоломок: лёгкие, средние и сложные, по 10. Начинается с обучения.
      </p>
      <div
        className="kr-row"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <a className="pb-btn pb-btn--secondary kr-solid kr-bubbles" href={href} aria-describedby={titleId}>
          {solved === 0 ? "Играть" : "Продолжить"}
        </a>
      </div>
    </li>
  );
}

/**
 * /purgatory: the test hub for games that are not on the main page yet. Not linked from the site and not indexed.
 *
 * @returns The page.
 */
function PurgatoryPage(): ReactElement {
  const solved = useSolved();
  return (
    <div className="pb-root" lang="ru">
      <div className="kr-hub">
        <header className="kr-hub__top">
          <div className="kr-answer">
            <Link className="kr-link" to="/">
              ← Все игры
            </Link>
            <h1 className="pb-title">Чистилище</h1>
            <p className="pb-body pb-muted">Игры на проверке, до выхода на главную</p>
          </div>
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          <p className="pb-body kr-lead">
            Логические головоломки: правила, обучение и по 30 задач в каждой. Прогресс хранится только в этом
            браузере.
          </p>
          <ul className="kr-hub__grid">
            {PURGATORY_GAMES.map((game) => (
              <PurgatoryCard key={game.id} game={game} solved={solved[game.id] ?? 0} />
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/purgatory")({
  component: PurgatoryPage,
  head: () => ({
    meta: [{ title: TITLE }, { content: "noindex", name: "robots" }],
  }),
});
