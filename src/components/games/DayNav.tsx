import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { useAccount } from "@/hooks/use-account";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { dayRangeOf, neighbourDays } from "@/lib/games/day-ranges";
import type { HubGame } from "@/lib/hub/games";

export interface DayNavProps {
  /** The game. */
  game: HubGame;
  /** Day on screen. */
  day: number;
  /** Language tag, for the date and the word before it; Russian when left out. */
  lang?: string;
  /** Text of the button to the hub; the Russian one when left out. */
  otherGames?: string;
  /** Whether days after today open for the site owner; true when left out (`src/lib/games/day-ranges.ts`). */
  ownerAhead?: boolean;
}

const RU_OTHER_GAMES = "Сыграть в другие игры дня";
const EN_OTHER_GAMES = "Play the other daily games";

/**
 * Buttons at the end of a day, two rows of two: the same game for the day before and, once it opens, the day after;
 * then the game's archive and the hub.
 *
 * @param props - Game, day and words.
 * @returns The buttons.
 */
export function DayNav(props: DayNavProps): ReactElement {
  const { game, day } = props;
  const lang = props.lang ?? "ru";
  const unlocked = useAccount().user?.admin === true && props.ownerAhead !== false;
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(dayIndexSince(game.anchor, Date.now()));
  }, [game.anchor]);

  const near = today === null ? null : neighbourDays(dayRangeOf(game.id), day, today, unlocked);
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" });
  const joint = lang === "ru" ? "за" : "for";
  const label = (index: number): string =>
    `${game.name} ${joint} ${date.format(dateSince(game.anchor, index))}`;
  const route = game.route;
  const button = "pb-btn pb-btn--secondary kr-solid kr-wrap";
  const link = (index: number): ReactElement | null =>
    route === null ? null : (
      <Link className={button} to={route} search={index === today ? {} : { day: index }}>
        {label(index)}
      </Link>
    );
  const before = near === null || near.before === null ? null : link(near.before);
  const after = near === null || near.after === null ? null : link(near.after);
  const archiveName = lang === "ru" ? `Архив «${game.name}»` : `${game.name} archive`;

  return (
    <div className="kr-actions">
      {before === null && after === null ? null : (
        <div className="kr-pair">
          {before ?? <span />}
          {after ?? <span />}
        </div>
      )}
      <div className="kr-pair">
        {route === null ? (
          <span />
        ) : (
          <Link className={button} to={`${route}/archive`}>
            {archiveName}
          </Link>
        )}
        <Link className={button} to="/">
          {props.otherGames ?? (lang === "en" ? EN_OTHER_GAMES : RU_OTHER_GAMES)}
        </Link>
      </div>
    </div>
  );
}
