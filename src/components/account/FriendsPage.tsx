import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { refreshAccount } from "@/lib/account/client";
import {
  acceptInvite,
  fetchFriends,
  friendAction,
  inviteMessage,
  inviteUrl,
  peekInvite,
} from "@/lib/account/friends";
import type {
  Brief,
  Friend,
  FriendAction,
  FriendLists,
  FriendOfFriend,
  Person,
  Relation,
} from "@/lib/account/friends";
import { collectPlayed, topGames } from "@/lib/account/my-stats";
import { PROFILE_GAMES } from "@/lib/account/profile-stats";
import { plural, shortDate } from "@/lib/account/words";
import { hubGame, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

interface Words {
  failed: string;
  noResults: string;
  noName: string;
  streaks: string;
  sent: string;
  acceptRequest: string;
  add: string;
  inviteTitle: string;
  inviteText: string;
  copyInvite: string;
  copied: string;
  copyFailed: string;
  staleInvite: string;
  ownInvite: string;
  alreadyFriends: (name: string) => string;
  invitesYou: (name: string) => string;
  invitePerks: string;
  addToFriends: string;
  requestFrom: (date: string) => string;
  requestsTitle: string;
  accept: string;
  decline: string;
  friends: string;
  noFriends: string;
  fofTitle: string;
  mutual: (names: string, more: boolean) => string;
  outgoing: string;
  cancel: string;
  loading: string;
  signedOutPlain: string;
  signedOutInvite: string;
  unavailable: string;
  caption: string;
}

const WORDS: Record<Lang, Words> = {
  en: {
    accept: "Accept",
    acceptRequest: "Accept request",
    add: "Add",
    addToFriends: "Add as a friend",
    alreadyFriends: (name) => `${name} is already your friend.`,
    cancel: "Cancel",
    caption: "Account",
    copied: "Text copied: paste it into a messenger.",
    copyFailed: "Could not copy: select the text above.",
    copyInvite: "Message real-life friends",
    decline: "Decline",
    failed: "That did not work. Try again.",
    friends: "Friends",
    fofTitle: "Friends of friends",
    inviteText: "Text with an invite link: whoever opens the link and signs in becomes your friend at once.",
    inviteTitle: "Invite friends",
    invitePerks: "Friends see each other's streaks and results.",
    invitesYou: (name) => `${name} invites you to be friends`,
    loading: "Loading friends…",
    mutual: (names, more) => `Mutual friends: ${names}${more ? " and others" : ""}`,
    noFriends: "No friends yet. Invite friends with the link below, or open a player's profile by their name in the day's table.",
    noName: "No name",
    noResults: "No results in the tables yet",
    ownInvite: "This is your own invite link. Send it to your friends.",
    outgoing: "Sent requests",
    requestFrom: (date) => `Request from ${date}`,
    requestsTitle: "Friend requests",
    sent: "Request sent",
    signedOutInvite: "You have been invited to be friends. Sign in to accept the invitation.",
    signedOutPlain: "Friends are visible only to signed-in players.",
    staleInvite: "This invite link is out of date or wrong. Ask your friend for a new one.",
    streaks: "Streaks",
    unavailable: "The friends list is unavailable now. Try again later.",
  },
  ru: {
    accept: "Принять",
    acceptRequest: "Принять заявку",
    add: "Добавить",
    addToFriends: "Добавить в друзья",
    alreadyFriends: (name) => `${name} уже у вас в друзьях.`,
    cancel: "Отменить",
    caption: "Аккаунт",
    copied: "Текст скопирован: вставьте его в мессенджер.",
    copyFailed: "Не получилось скопировать: выделите текст выше.",
    copyInvite: "Написать настоящим друзьям",
    decline: "Отклонить",
    failed: "Не получилось. Попробуйте ещё раз.",
    friends: "Друзья",
    fofTitle: "Друзья друзей",
    inviteText: "Текст со ссылкой-приглашением: кто откроет ссылку и войдёт, сразу станет вашим другом.",
    inviteTitle: "Позвать друзей",
    invitePerks: "Друзья видят серии и результаты друг друга.",
    invitesYou: (name) => `${name} зовёт вас в друзья`,
    loading: "Загружаю друзей…",
    mutual: (names, more) => `Общие друзья: ${names}${more ? " и другие" : ""}`,
    noFriends: "Друзей пока нет. Позовите друзей ссылкой ниже или откройте профиль игрока по имени в таблице дня.",
    noName: "Без имени",
    noResults: "Пока без результатов в таблицах",
    ownInvite: "Это ваша собственная ссылка-приглашение. Отправьте её друзьям.",
    outgoing: "Отправленные заявки",
    requestFrom: (date) => `Заявка от ${date}`,
    requestsTitle: "Заявки в друзья",
    sent: "Заявка отправлена",
    signedOutInvite: "Вас позвали в друзья. Войдите, чтобы принять приглашение.",
    signedOutPlain: "Друзья видны только тем, кто вошёл в аккаунт.",
    staleInvite: "Ссылка-приглашение устарела или неверна. Попросите у друга новую.",
    streaks: "Серии",
    unavailable: "Список друзей сейчас недоступен. Попробуйте позже.",
  },
};

const COPIED_MS = 4000;

/**
 * The short stats line of a player: since when, how many days solved, in how many games.
 *
 * @param brief - Stats from the API.
 * @param lang - Language of the interface.
 * @returns The line.
 */
export function briefLine(brief: Readonly<Brief>, lang: Lang = "ru"): string {
  if (brief.first === null || brief.games === 0) {
    return WORDS[lang].noResults;
  }
  if (lang === "en") {
    const puzzles = brief.solved === 1 ? "puzzle" : "puzzles";
    const games = brief.games === 1 ? "game" : "games";
    return `Plays since ${shortDate(brief.first, Date.now(), lang)} · ${String(brief.solved)} ${puzzles} solved in ${String(brief.games)} ${games}`;
  }
  const solved = `решено ${String(brief.solved)} ${plural(brief.solved, "выпуск", "выпуска", "выпусков")}`;
  const games = `в ${String(brief.games)} ${plural(brief.games, "игре", "играх", "играх")}`;
  return `Играет с ${shortDate(brief.first)} · ${solved} ${games}`;
}

/**
 * The streaks of a friend, by game name, longest first.
 *
 * @param friend - The friend.
 * @param lang - Language of the interface.
 * @returns For example «Кругозор: 5 дней подряд», or null when no streak is going.
 */
export function streaksLine(friend: Readonly<Friend>, lang: Lang = "ru"): string | null {
  const parts = friend.games
    .filter((game) => game.streak > 0)
    .toSorted((first, second) => second.streak - first.streak)
    .flatMap((game) => {
      const known = PROFILE_GAMES.find((each) => each.legacyId === game.game);
      return known === undefined ? [] : [`${localGame(hubGame(known.id), lang).name}: ${String(game.streak)}`];
    });
  return parts.length === 0 ? null : `${WORDS[lang].streaks}: ${parts.join(", ")}`;
}

function PersonName(props: { person: Person }): ReactElement {
  const { person } = props;
  const { lang } = useLang();
  const name = person.name === "" ? WORDS[lang].noName : person.name;
  if (!person.profile) {
    return <span className="kr-person__name">{name}</span>;
  }
  return (
    <Link className="kr-link kr-person__name" to="/u/$pid" params={{ pid: person.id }}>
      {name}
    </Link>
  );
}

interface PersonRowProps {
  person: Person;
  lines: ReadonlyArray<string | null>;
  children?: ReactNode;
}

function PersonRow(props: PersonRowProps): ReactElement {
  const { person, lines, children } = props;
  return (
    <li className="kr-people__row">
      <div className="kr-person">
        <Avatar name={person.name} pid={person.id} version={person.avatar} size="sm" />
        <div className="kr-person__text">
          <PersonName person={person} />
          {lines.flatMap((line) =>
            line === null ? [] : [
              <span key={line} className="kr-person__meta">
                {line}
              </span>,
            ],
          )}
        </div>
      </div>
      {children === undefined ? null : <div className="kr-row">{children}</div>}
    </li>
  );
}

interface ActionButtonProps {
  label: string;
  main?: boolean;
  busy: boolean;
  onClick: () => void;
}

function ActionButton(props: ActionButtonProps): ReactElement {
  const { label, main = false, busy, onClick } = props;
  return (
    <Button
      variant={main ? "secondary" : "ghost"}
      className={main ? "kr-solid" : undefined}
      disabled={busy}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

function FofButtons(props: {
  person: FriendOfFriend;
  busy: boolean;
  onAction: (person: Person, action: FriendAction) => void;
}): ReactElement {
  const { person, busy, onAction } = props;
  const state: Relation = person.state;
  const { lang } = useLang();
  const words = WORDS[lang];
  if (state === "sent") {
    return <span className="kr-badge">{words.sent}</span>;
  }
  if (state === "incoming") {
    return (
      <ActionButton
        label={words.acceptRequest}
        main
        busy={busy}
        onClick={() => {
          onAction(person, { accept: true, kind: "respond" });
        }}
      />
    );
  }
  return (
    <ActionButton
      label={words.add}
      main
      busy={busy}
      onClick={() => {
        onAction(person, { kind: "request" });
      }}
    />
  );
}

function InviteFriends(props: { invite: string | null }): ReactElement | null {
  const { invite } = props;
  const { lang } = useLang();
  const words = WORDS[lang];
  const [games, setGames] = useState<Array<string>>([]);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    setGames(topGames(collectPlayed(), undefined, lang));
  }, [lang]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCopied(null);
    }, copied === null ? 0 : COPIED_MS);
    return (): void => {
      window.clearTimeout(timer);
    };
  }, [copied]);
  if (invite === null) {
    return null;
  }
  const text = inviteMessage(games, inviteUrl(invite), lang);
  return (
    <section className="kr-card" aria-labelledby="invite-title">
      <h2 id="invite-title" className="kr-card__title">
        {words.inviteTitle}
      </h2>
      <p className="pb-body">{words.inviteText}</p>
      <p className="kr-quote pb-body">{text}</p>
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          onClick={() => {
            void (async (): Promise<void> => {
              try {
                await navigator.clipboard.writeText(text);
                setCopied("yes");
              } catch {
                setCopied("no");
              }
            })();
          }}
        >
          {words.copyInvite}
        </Button>
        <span className="pb-body pb-muted" role="status" aria-live="polite">
          {copied === "yes" ? words.copied : null}
          {copied === "no" ? words.copyFailed : null}
        </span>
      </div>
    </section>
  );
}

function InviteNote(props: { token: string; onDone: () => void }): ReactElement | null {
  const { token, onDone } = props;
  const { lang } = useLang();
  const words = WORDS[lang];
  const [peek, setPeek] = useState<{ name: string; state: Relation | null } | "bad" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void (async (): Promise<void> => {
      setPeek((await peekInvite(token)) ?? "bad");
    })();
  }, [token]);
  if (peek === null) {
    return null;
  }
  if (peek === "bad") {
    return (
      <section className="kr-card">
        <p className="pb-body">{words.staleInvite}</p>
      </section>
    );
  }
  if (peek.state === "self") {
    return (
      <section className="kr-card">
        <p className="pb-body">{words.ownInvite}</p>
      </section>
    );
  }
  if (peek.state === "friends") {
    return (
      <section className="kr-card">
        <p className="pb-body">{words.alreadyFriends(peek.name)}</p>
      </section>
    );
  }
  return (
    <section className="kr-card" aria-labelledby="invite-note-title">
      <h2 id="invite-note-title" className="kr-card__title">
        {words.invitesYou(peek.name)}
      </h2>
      <p className="pb-body">{words.invitePerks}</p>
      {failed ? (
        <p className="kr-error" role="alert">
          {words.failed}
        </p>
      ) : null}
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setFailed(false);
            void (async (): Promise<void> => {
              const ok = await acceptInvite(token);
              setBusy(false);
              if (ok) {
                onDone();
              } else {
                setFailed(true);
              }
            })();
          }}
        >
          {words.addToFriends}
        </Button>
      </div>
    </section>
  );
}

function requestDate(person: Readonly<Person>, lang: Lang): string | null {
  return person.at === undefined ? null : WORDS[lang].requestFrom(shortDate(person.at, Date.now(), lang));
}

interface BodyProps {
  lists: FriendLists;
  invite: string | null;
  busy: boolean;
  error: boolean;
  onAction: (person: Person, action: FriendAction) => void;
  onInviteDone: () => void;
}

function FriendsBody(props: BodyProps): ReactElement {
  const { lists, invite, busy, error, onAction, onInviteDone } = props;
  const { lang } = useLang();
  const words = WORDS[lang];
  return (
    <>
      {invite === null ? null : <InviteNote token={invite} onDone={onInviteDone} />}
      {error ? (
        <p className="kr-error" role="alert">
          {words.failed}
        </p>
      ) : null}
      {lists.incoming.length === 0 ? null : (
        <section className="kr-card" aria-labelledby="incoming-title">
          <h2 id="incoming-title" className="kr-card__title">
            {words.requestsTitle}
          </h2>
          <ul className="kr-people">
            {lists.incoming.map((person) => (
              <PersonRow key={person.id} person={person} lines={[briefLine(person.brief, lang), requestDate(person, lang)]}>
                <ActionButton
                  label={words.accept}
                  main
                  busy={busy}
                  onClick={() => {
                    onAction(person, { accept: true, kind: "respond" });
                  }}
                />
                <ActionButton
                  label={words.decline}
                  busy={busy}
                  onClick={() => {
                    onAction(person, { accept: false, kind: "respond" });
                  }}
                />
              </PersonRow>
            ))}
          </ul>
        </section>
      )}
      <section className="kr-card" aria-labelledby="friends-title">
        <h2 id="friends-title" className="kr-card__title">
          {words.friends}
        </h2>
        {lists.friends.length === 0 ? (
          <p className="pb-body pb-muted">{words.noFriends}</p>
        ) : (
          <ul className="kr-people">
            {lists.friends.map((friend) => (
              <PersonRow key={friend.id} person={friend} lines={[briefLine(friend.brief, lang), streaksLine(friend, lang)]} />
            ))}
          </ul>
        )}
      </section>
      <InviteFriends invite={lists.invite ?? null} />
      {lists.fof.length === 0 ? null : (
        <section className="kr-card" aria-labelledby="fof-title">
          <h2 id="fof-title" className="kr-card__title">
            {words.fofTitle}
          </h2>
          <ul className="kr-people">
            {lists.fof.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                lines={[words.mutual(person.via.join(", "), person.mutual > person.via.length), briefLine(person.brief, lang)]}
              >
                <FofButtons person={person} busy={busy} onAction={onAction} />
              </PersonRow>
            ))}
          </ul>
        </section>
      )}
      {lists.outgoing.length === 0 ? null : (
        <section className="kr-card" aria-labelledby="outgoing-title">
          <h2 id="outgoing-title" className="kr-card__title">
            {words.outgoing}
          </h2>
          <ul className="kr-people">
            {lists.outgoing.map((person) => (
              <PersonRow key={person.id} person={person} lines={[briefLine(person.brief, lang), requestDate(person, lang)]}>
                <ActionButton
                  label={words.cancel}
                  busy={busy}
                  onClick={() => {
                    onAction(person, { kind: "remove" });
                  }}
                />
              </PersonRow>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export interface FriendsPageProps {
  /** Invite token from the link `?invite=`, if the page was opened from one. */
  invite?: string | undefined;
}

/**
 * The player's friends: incoming requests with each player's short stats, friends with their streaks, the invite
 * text («Написать настоящим друзьям»), friends of friends to add, and sent requests. Opened from an invite link, it
 * offers to accept it. Signed-in players only.
 *
 * @param props - The invite token of the link.
 * @returns The page.
 */
export function FriendsPage(props: FriendsPageProps): ReactElement {
  const { invite = null } = props;
  const { lang } = useLang();
  const words = WORDS[lang];
  const account = useAccount();
  const navigate = useNavigate();
  const userId = account.user?.id ?? null;
  const [lists, setLists] = useState<FriendLists | "signed-out" | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLists((await fetchFriends()) ?? "failed");
  }, []);

  useEffect(() => {
    void load();
  }, [load, userId]);

  const act = (person: Person, action: FriendAction): void => {
    setBusy(true);
    setError(false);
    void (async (): Promise<void> => {
      const state = await friendAction(person.id, action);
      if (state === null) {
        setError(true);
      }
      await Promise.all([load(), refreshAccount()]);
      setBusy(false);
    })();
  };

  let body: ReactElement = <Loader label={words.loading} />;
  if (lists === "signed-out") {
    body = (
      <SignedOutNote
        text={
          invite === null ? words.signedOutPlain : words.signedOutInvite
        }
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (lists === "failed") {
    body = <p className="pb-body">{words.unavailable}</p>;
  } else if (lists !== null) {
    body = (
      <FriendsBody
        lists={lists}
        invite={invite}
        busy={busy}
        error={error}
        onAction={act}
        onInviteDone={() => {
          void navigate({ replace: true, search: {}, to: "/u/friends" });
          void load();
        }}
      />
    );
  }

  return (
    <AccountPage caption={words.caption} title={words.friends} accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
