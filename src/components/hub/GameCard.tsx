import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { MouseEvent, ReactElement } from "react";

import { daysWord } from "@/components/game/SignInPrompt";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { useTakenDays } from "@/hooks/use-taken-days";
import { track } from "@/lib/analytics";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { formatPoints, isFinished, isStarted, pointsOf, recordOf } from "@/lib/game/player";
import type { Player, Stats } from "@/lib/game/player";
import { entryOf, streakOf } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";
import { LIVE_SITE, TAG_WORDS } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";

const WEEK = 7;

interface StripDay {
  /** Day index. */
  index: number;
  /** Date in words. */
  date: string;
  /** not played, started or finished. */
  state: "todo" | "progress" | "done";
  /** Score of a finished day. */
  detail: string;
}

function lastWeek(
  lang: Lang,
  game: Readonly<HubGame>,
  player: Readonly<Player>,
  progress: Readonly<Progress>,
  today: number,
): Array<StripDay> {
  const shortDate = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" });
  return Array.from({ length: WEEK }, (_, offset) => {
    const index = today - (WEEK - 1) + offset;
    if (!game.local) {
      const entry = entryOf(progress, game.id, index);
      const date = shortDate.format(dateSince(game.anchor, index));
      if (entry === null) {
        return { date, detail: "", index, state: "todo" };
      }
      return { date, detail: entry.summary, index, state: entry.finished ? "done" : "progress" };
    }
    const record = game.local ? recordOf(player, index) : null;
    const date = shortDate.format(dateSince(game.anchor, index));
    if (record !== null && isFinished(record)) {
      const detail = `${formatPoints(pointsOf(record.results))}/${String(record.results.length)}`;
      return { date, detail, index, state: "done" };
    }
    return { date, detail: "", index, state: isStarted(record) ? "progress" : "todo" };
  });
}

/**
 * Clicks on the card's own buttons stay with them, so the card does not open the game a second time.
 *
 * @param event - The click.
 */
function keepOwnTarget(event: MouseEvent<HTMLDivElement>): void {
  event.stopPropagation();
}

const WORDS = {
  en: {
    archive: "Archive",
    askAccount: "To mark games as favourites, create an account! It’s free and quick!",
    heartAdd: (name: string) => `Add ${name} to My games`,
    heartRemove: (name: string) => `Remove ${name} from My games`,
    newGame: "New",
    pick: "Author’s pick",
    newTab: " (opens in a new tab)",
    play: "Play",
    played: (detail: string) => (detail === "" ? "Played" : `Played · ${detail}`),
    resume: "Continue",
    started: "Started",
    states: { done: "played", progress: "started", todo: "not played" },
    streak: (streak: number, played: number) => (
      <>
        Streak: <strong>{streak}</strong> · days played: <strong>{played}</strong>
      </>
    ),
    todo: "Not played today yet",
    week: "Last seven days",
  },
  ru: {
    archive: "Архив",
    askAccount: "Чтобы отмечать игры как любимые, создайте аккаунт! Это бесплатно и быстро!",
    heartAdd: (name: string) => `Добавить «${name}» в «Мои игры»`,
    heartRemove: (name: string) => `Убрать «${name}» из «Моих игр»`,
    newGame: "Новая",
    pick: "Автор рекомендует",
    newTab: " (в новой вкладке)",
    play: "Играть",
    played: (detail: string) => (detail === "" ? "Сыграно" : `Сыграно · ${detail}`),
    resume: "Продолжить",
    started: "Начато",
    states: { done: "сыграно", progress: "начато", todo: "не сыграно" },
    streak: (streak: number, played: number) => (
      <>
        Серия: <strong>{streak}</strong> {daysWord(streak)} · сыграно дней:{" "}
        <strong>{played}</strong>
      </>
    ),
    todo: "Сегодня ещё не сыграно",
    week: "Последние семь дней",
  },
};

export interface GameCardProps {
  /** The game. */
  game: HubGame;
  /** Player state. */
  player: Player;
  /** Progress in the other games. */
  progress: Progress;
  /** The player's Которыб numbers. */
  stats: Stats;
  /** Current time in ms since epoch. */
  now: number;
  /** Language of the card; Russian when left out. */
  lang?: Lang;
  /** Place of the card in its list, from 1, for analytics. */
  position?: number;
  /** Which list the card is in (`all`, `mine`, `more`, or a game kind), for analytics. */
  view?: string;
  /** Whether the game is in «Мои игры»: the heart is filled. */
  mine?: boolean;
  /** Puts the game into «Мои игры» or takes it out; left out for a player without an account. */
  onToggleMine?: (() => void) | undefined;
}

/**
 * One game on the hub, painted in the game's pastel: status of today, the last seven days, streak and links.
 *
 * @param props - The game and the player's progress.
 * @returns The card.
 */
export function GameCard(props: GameCardProps): ReactElement {
  const { game, player, progress, stats, now } = props;
  const lang = props.lang ?? "ru";
  const words = WORDS[lang];
  const today = dayIndexSince(game.anchor, now);
  const week = lastWeek(lang, game, player, progress, today);
  const current = week.at(-1);
  const state = current?.state ?? "todo";
  let status = words.todo;
  if (state === "done") {
    status = words.played(current?.detail ?? "");
  } else if (state === "progress") {
    status = words.started;
  }
  const taken = useTakenDays(game.id, progress);
  const streak = game.local ? stats.streak : streakOf(progress, game.id, today, taken);
  const played = game.local
    ? Object.values(player.days).filter((record) => isStarted(record)).length
    : Object.keys(progress.days[game.id] ?? {}).length;
  const playLabel = state === "todo" ? words.play : words.resume;
  const titleId = `game-${game.id}`;
  const navigate = useNavigate();
  const route = game.route;
  const mine = props.mine === true;
  const [askAccount, setAskAccount] = useState(false);
  // Right after a heart is filled the pointer is still on it: no broken heart until the pointer leaves.
  const [justLiked, setJustLiked] = useState(false);

  /**
   * The heart: with an account it puts the game into «Мои игры» or takes it out, without one it asks to sign up.
   *
   * @param event - The click, kept from opening the game.
   */
  function pressHeart(event: MouseEvent<HTMLButtonElement>): void {
    event.stopPropagation();
    if (props.onToggleMine === undefined) {
      setAskAccount(!askAccount);
      return;
    }
    setJustLiked(!mine);
    props.onToggleMine();
  }

  /**
   * Sends `game_card_clicked`: which game, where its card stood and which part was clicked.
   *
   * @param part - The card itself, its Play button or its Archive link.
   */
  function noteClick(part: "card" | "play" | "archive"): void {
    track("game_card_clicked", {
      game: game.id,
      is_new: game.isNew,
      part,
      position: props.position ?? null,
      state,
      view: props.view ?? null,
    });
  }

  /**
   * A click anywhere on the card opens the game, as the Play button does.
   */
  function openGame(): void {
    noteClick("card");
    if (route === null) {
      window.open(`${LIVE_SITE}${game.path}`, "_blank", "noopener,noreferrer");
      return;
    }
    void navigate({ to: route });
  }

  return (
    <li
      className="kr-gamecard kr-gamecard--link pb-grain"
      style={cssVars({ "--pb-game": game.color })}
      onClick={openGame}
    >
      <div className="kr-gamecard__head">
        <div className="kr-answer">
          <div className="kr-gamecard__title">
            <h2 id={titleId} className="kr-card__title">
              {game.name}
              {/* The space lets a long badge move under the name instead of running under the heart. */}
              {game.isNew ? (
                <>
                  {" "}
                  <span className="kr-badge kr-gamecard__new">{words.newGame}</span>
                </>
              ) : null}
              {game.isPick === true ? (
                <>
                  {" "}
                  <span className="kr-badge kr-gamecard__new">{words.pick}</span>
                </>
              ) : null}
            </h2>
            <button
              type="button"
              className={cx("kr-heart", mine && "kr-heart--on", justLiked && "kr-heart--fresh")}
              aria-pressed={mine}
              aria-label={mine ? words.heartRemove(game.name) : words.heartAdd(game.name)}
              aria-expanded={props.onToggleMine === undefined ? askAccount : undefined}
              onClick={pressHeart}
              onMouseLeave={() => {
                setJustLiked(false);
              }}
            >
              {mine ? (
                <>
                  <span className="kr-heart__full" aria-hidden="true">
                    ❤️
                  </span>
                  <span className="kr-heart__broken" aria-hidden="true">
                    💔
                  </span>
                </>
              ) : (
                <span aria-hidden="true">🤍</span>
              )}
            </button>
          </div>
          {askAccount ? (
            <p className="pb-body kr-gamecard__ask" role="status">
              {words.askAccount}
            </p>
          ) : null}
          <p className="pb-body">{game.tagline}</p>
          <p className="pb-caption kr-gamecard__tags">
            {game.tags.map((tag) => TAG_WORDS[lang][tag].card).join(" · ")}
          </p>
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
        <span className={cx("kr-badge", state === "done" && "kr-badge--win")}>{status}</span>
      </p>
      <ol className="kr-strip" aria-label={words.week}>
        {week.map((day) => (
          <li
            key={day.index}
            className={cx(
              "kr-strip__cell",
              `kr-strip__cell--${day.state}`,
              day.index === today && "kr-strip__cell--today",
            )}
          >
            <span aria-hidden="true">{day.state === "done" ? "✓" : ""}</span>
            <span className="sr-only">
              {day.date}: {words.states[day.state]}
              {day.detail === "" ? "" : `, ${day.detail}`}
            </span>
          </li>
        ))}
      </ol>
      <p className="pb-body">{words.streak(streak, played)}</p>
      <div className="kr-row" onClick={keepOwnTarget}>
        {game.route === null ? (
          <>
            <a
              className="pb-btn pb-btn--secondary kr-solid kr-bubbles"
              href={`${LIVE_SITE}${game.path}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={titleId}
              onClick={() => {
                noteClick("play");
              }}
            >
              {playLabel}
              <span className="sr-only">{words.newTab}</span>
            </a>
            <a
              className="pb-btn pb-btn--ghost"
              href={`${LIVE_SITE}${game.path}${game.archive}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={titleId}
              onClick={() => {
                noteClick("archive");
              }}
            >
              {words.archive}
              <span className="sr-only">{words.newTab}</span>
            </a>
          </>
        ) : (
          <>
            <Link
              className="pb-btn pb-btn--secondary kr-solid kr-bubbles"
              to={game.route}
              aria-describedby={titleId}
              onClick={() => {
                noteClick("play");
              }}
            >
              {playLabel}
            </Link>
            {game.local ? (
              <Link
                className="pb-btn pb-btn--ghost"
                to="/kotoryb/archive"
                aria-describedby={titleId}
                onClick={() => {
                  noteClick("archive");
                }}
              >
                {words.archive}
              </Link>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}
