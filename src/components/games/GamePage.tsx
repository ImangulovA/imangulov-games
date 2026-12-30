import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";

import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { localGame } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";

/** Props of {@link GamePage}. */
export interface GamePageProps {
  /** The game. */
  game: HubGame;
  /** Language tag of the page. */
  lang: string;
  /** Heading. */
  title: string;
  /** Text of the link back to the game. */
  back: string;
  /** Content. */
  children: ReactNode;
}

/**
 * Frame of a game's side page (table of the day, archive, stats): game name, heading and a link to today's game,
 * in the game's colour.
 *
 * @param props - Game, words and content.
 * @returns The page.
 */
export function GamePage(props: GamePageProps): ReactElement {
  const { lang, title, back, children } = props;
  const game = localGame(props.game, lang === "en" ? "en" : "ru");
  return (
    <div className="pb-root" lang={lang}>
      <div className="pb-game pb-game--page pb-grain" style={cssVars({ "--pb-game": game.color })}>
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">{game.name}</p>
              <h1 className="pb-title">{title}</h1>
            </div>
            <div className="kr-page__tools">
              {game.route === null ? null : (
                <Link className="pb-btn pb-btn--secondary kr-solid" to={game.route}>
                  {back}
                </Link>
              )}
              <ThemeSwitch />
              <LangSwitch />
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
