import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";

import { AccountControl } from "@/components/game/AccountControl";
import { Button } from "@/design-system/reading-room/Button";
import { useLang } from "@/hooks/use-lang";

const WORDS = {
  en: { allGames: "← All games", signIn: "Sign in" },
  ru: { allGames: "← Все игры", signIn: "Войти" },
};

export interface AccountPageProps {
  /** Small caption above the title. */
  caption: string;
  /** Page title. */
  title: string;
  /** Picture shown left of the caption and title (the player's avatar on a profile). */
  avatar?: ReactNode;
  /** Whether the sign-in window is open. */
  accountOpen: boolean;
  /** Opens or closes the sign-in window. */
  onAccountOpenChange: (open: boolean) => void;
  /** Page content. */
  children: ReactNode;
}

/**
 * Frame of the account pages (player profile, friends): back link, title, the account button, one column.
 *
 * @param props - Title, sign-in window state and content.
 * @returns The page.
 */
export function AccountPage(props: AccountPageProps): ReactElement {
  const { caption, title, avatar, accountOpen, onAccountOpenChange, children } = props;
  const { lang } = useLang();
  return (
    <div className="pb-root" lang={lang}>
      <div className="kr-hub">
        <header className="kr-hub__top">
          <div className="kr-answer">
            <Link className="kr-link" to="/">
              {WORDS[lang].allGames}
            </Link>
            {avatar === undefined ? (
              <>
                <p className="pb-caption pb-muted">{caption}</p>
                <h1 className="pb-title">{title}</h1>
              </>
            ) : (
              <div className="kr-page-head">
                {avatar}
                <div>
                  <p className="pb-caption pb-muted">{caption}</p>
                  <h1 className="pb-title">{title}</h1>
                </div>
              </div>
            )}
          </div>
          <div className="kr-hub__actions">
            <AccountControl open={accountOpen} onOpenChange={onAccountOpenChange} />
          </div>
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

export interface SignedOutNoteProps {
  /** What only signed-in players see. */
  text: string;
  /** Opens sign-in. */
  onSignIn: () => void;
}

/**
 * What a signed-out visitor sees instead of a page for signed-in players.
 *
 * @param props - Text and the sign-in action.
 * @returns The note.
 */
export function SignedOutNote(props: SignedOutNoteProps): ReactElement {
  const { text, onSignIn } = props;
  const { lang } = useLang();
  return (
    <section className="kr-card">
      <p className="pb-body">{text}</p>
      <div className="kr-row">
        <Button variant="secondary" className="kr-solid" onClick={onSignIn}>
          {WORDS[lang].signIn}
        </Button>
      </div>
    </section>
  );
}
