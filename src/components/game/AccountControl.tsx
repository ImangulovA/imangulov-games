import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@radix-ui/react-dropdown-menu";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";

import { Avatar } from "@/components/account/Avatar";
import { Button } from "@/design-system/reading-room/Button";
import { IconAccount } from "@/design-system/reading-room/Icons";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { displayName, signOutAccount } from "@/lib/account/client";
import { plural } from "@/lib/account/words";
import type { Lang } from "@/lib/lang";

import { AccountDialog } from "./GameDialogs";

interface Words {
  signIn: string;
  signedOut: string;
  stats: string;
  friends: string;
  settings: string;
  signOut: string;
  account: (name: string, incoming: number) => string;
}

const WORDS: Record<Lang, Words> = {
  en: {
    account: (name, incoming) =>
      `Account: ${name}${incoming > 0 ? `, ${String(incoming)} ${requestsWord(incoming, "en")} to be friends` : ""}`,
    friends: "Friends",
    settings: "Settings",
    signIn: "Sign in",
    signOut: "Sign out",
    signedOut: "You have signed out",
    stats: "Statistics",
  },
  ru: {
    account: (name, incoming) =>
      `Аккаунт: ${name}${incoming > 0 ? `, ${String(incoming)} ${requestsWord(incoming)} в друзья` : ""}`,
    friends: "Друзья",
    settings: "Настройки",
    signIn: "Войти",
    signOut: "Выйти",
    signedOut: "Вы вышли из аккаунта",
    stats: "Статистика",
  },
};

/** Badge numbers above this print as «9+». */
const BADGE_MAX = 9;

export interface AccountControlProps {
  /** Whether the sign-in window is open. */
  open: boolean;
  /** Opens or closes the sign-in window. */
  onOpenChange: (open: boolean) => void;
}

/**
 * «заявка», «заявки» or «заявок» for a count.
 *
 * @param count - Number of requests.
 * @param lang - Language of the interface.
 * @returns The word.
 */
export function requestsWord(count: number, lang: Lang = "ru"): string {
  if (lang === "en") {
    return count === 1 ? "request" : "requests";
  }
  return plural(count, "заявка", "заявки", "заявок");
}

/**
 * The count printed on the badge.
 *
 * @param count - Waiting friend requests.
 * @returns Text of the badge.
 */
export function badgeText(count: number): string {
  return count > BADGE_MAX ? `${String(BADGE_MAX)}+` : String(count);
}

/**
 * The account button of every header. Signed out: opens the sign-in window. Signed in: the avatar (or the letter),
 * with a badge of waiting friend requests in its lower left corner, opening the menu «Статистика», «Друзья»,
 * «Настройки», «Выйти». Renders nothing where the accounts API is missing or not yet known (as the original header
 * does), unless a signed-in player is cached.
 *
 * @param props - The sign-in window state.
 * @returns The button with its menu or window.
 */
export function AccountControl(props: AccountControlProps): ReactElement | null {
  const { open, onOpenChange } = props;
  const account = useAccount();
  const { lang } = useLang();
  const words = WORDS[lang];
  const [announcement, setAnnouncement] = useState("");
  const { user, incoming } = account;
  if (user === null && account.available !== true) {
    return null;
  }
  const status = (
    <span className="sr-only" role="status" aria-live="polite">
      {announcement}
    </span>
  );
  const dialog = (
    <AccountDialog
      open={open}
      onClose={() => {
        onOpenChange(false);
      }}
      account={account}
      onSignOut={() => {
        void (async (): Promise<void> => {
          await signOutAccount();
          onOpenChange(false);
          setAnnouncement(words.signedOut);
        })();
      }}
    />
  );
  if (user === null) {
    return (
      <>
        <Button
          variant="icon"
          aria-label={words.signIn}
          onClick={() => {
            onOpenChange(true);
          }}
        >
          <IconAccount />
        </Button>
        {status}
        {dialog}
      </>
    );
  }
  const name = displayName(account, lang);
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger className="pb-btn pb-btn--icon kr-account" aria-label={words.account(name, incoming)}>
          <Avatar name={name} initial={user.initial} pid={account.publicId} version={account.avatar} />
          {incoming > 0 ? (
            <span className="kr-account__badge" aria-hidden="true">
              {badgeText(incoming)}
            </span>
          ) : null}
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent className="kr-menu" align="end" sideOffset={6} collisionPadding={8}>
            <DropdownMenuLabel className="kr-menu__label pb-caption pb-muted">{name}</DropdownMenuLabel>
            <DropdownMenuItem asChild className="kr-menu__item">
              <Link to="/u/stats">{words.stats}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="kr-menu__item">
              <Link to="/u/friends">
                {words.friends}
                {incoming > 0 ? (
                  <span className="kr-menu__count">
                    {badgeText(incoming)}
                    <span className="sr-only">{` ${requestsWord(incoming, lang)}`}</span>
                  </span>
                ) : null}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="kr-menu__item">
              <Link to="/u/settings">{words.settings}</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="kr-menu__sep" />
            <DropdownMenuItem
              className="kr-menu__item"
              onSelect={() => {
                void (async (): Promise<void> => {
                  await signOutAccount();
                  setAnnouncement(words.signedOut);
                })();
              }}
            >
              {words.signOut}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenu>
      {status}
      {dialog}
    </>
  );
}
