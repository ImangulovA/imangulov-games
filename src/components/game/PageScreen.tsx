import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { cssVars } from "@/design-system/reading-room/css-vars";

import { KotorybHeader } from "./KotorybHeader";

export interface PageScreenProps {
  /** Page heading. */
  title: string;
  /** Page content. */
  children: ReactNode;
}

/**
 * A Которыб page next to the game (archive, table of the day, statistics): same pastel and header, one column.
 *
 * @param props - Heading and content.
 * @returns The page.
 */
export function PageScreen(props: PageScreenProps): ReactElement {
  const { title, children } = props;
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <div className="pb-root">
      <div
        className="pb-game pb-game--page pb-grain"
        style={cssVars({ "--pb-game": "var(--pb-game-kotoryb)" })}
      >
        <a className="kr-skip" href="#main">
          К содержанию
        </a>
        <KotorybHeader
          open={accountOpen}
          onOpenChange={setAccountOpen}
        />
        <main id="main" className="kr-page" tabIndex={-1}>
          <div className="kr-page__head">
            <div>
              <p className="pb-caption pb-muted">Которыб</p>
              <h1 className="pb-title">{title}</h1>
            </div>
            <Link className="pb-btn pb-btn--secondary kr-solid" to="/kotoryb">
              К сегодняшней игре
            </Link>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Placeholder shown until the browser has read the saved progress.
 *
 * @returns The loading line.
 */
export function PageLoading(): ReactElement {
  return <Loader label="Загрузка…" />;
}
