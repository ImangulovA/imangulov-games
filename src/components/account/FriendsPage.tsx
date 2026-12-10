import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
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

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

const FAILED = "Не получилось. Попробуйте ещё раз.";
const COPIED_MS = 4000;

/**
 * The short stats line of a player: since when, how many days solved, in how many games.
 *
 * @param brief - Stats from the API.
 * @returns The line.
 */
export function briefLine(brief: Readonly<Brief>): string {
  if (brief.first === null || brief.games === 0) {
    return "Пока без результатов в таблицах";
  }
  const solved = `решено ${String(brief.solved)} ${plural(brief.solved, "выпуск", "выпуска", "выпусков")}`;
  const games = `в ${String(brief.games)} ${plural(brief.games, "игре", "играх", "играх")}`;
  return `Играет с ${shortDate(brief.first)} · ${solved} ${games}`;
}

/**
 * The streaks of a friend, by game name, longest first.
 *
 * @param friend - The friend.
 * @returns For example «Кругозор: 5 дней подряд», or null when no streak is going.
 */
export function streaksLine(friend: Readonly<Friend>): string | null {
  const parts = friend.games
    .filter((game) => game.streak > 0)
    .toSorted((first, second) => second.streak - first.streak)
    .flatMap((game) => {
      const known = PROFILE_GAMES.find((each) => each.legacyId === game.game);
      return known === undefined ? [] : [`${known.name}: ${String(game.streak)}`];
    });
  return parts.length === 0 ? null : `Серии: ${parts.join(", ")}`;
}

function PersonName(props: { person: Person }): ReactElement {
  const { person } = props;
  const name = person.name === "" ? "Без имени" : person.name;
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
  if (state === "sent") {
    return <span className="kr-badge">Заявка отправлена</span>;
  }
  if (state === "incoming") {
    return (
      <ActionButton
        label="Принять заявку"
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
      label="Добавить"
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
  const [games, setGames] = useState<Array<string>>([]);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    setGames(topGames(collectPlayed()));
  }, []);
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
  const text = inviteMessage(games, inviteUrl(invite));
  return (
    <section className="kr-card" aria-labelledby="invite-title">
      <h2 id="invite-title" className="kr-card__title">
        Позвать друзей
      </h2>
      <p className="pb-body">
        Текст со ссылкой-приглашением: кто откроет ссылку и войдёт, сразу станет вашим другом.
      </p>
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
          Написать настоящим друзьям
        </Button>
        <span className="pb-body pb-muted" role="status" aria-live="polite">
          {copied === "yes" ? "Текст скопирован: вставьте его в мессенджер." : null}
          {copied === "no" ? "Не получилось скопировать: выделите текст выше." : null}
        </span>
      </div>
    </section>
  );
}

function InviteNote(props: { token: string; onDone: () => void }): ReactElement | null {
  const { token, onDone } = props;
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
        <p className="pb-body">Ссылка-приглашение устарела или неверна. Попросите у друга новую.</p>
      </section>
    );
  }
  if (peek.state === "self") {
    return (
      <section className="kr-card">
        <p className="pb-body">Это ваша собственная ссылка-приглашение. Отправьте её друзьям.</p>
      </section>
    );
  }
  if (peek.state === "friends") {
    return (
      <section className="kr-card">
        <p className="pb-body">{`${peek.name} уже у вас в друзьях.`}</p>
      </section>
    );
  }
  return (
    <section className="kr-card" aria-labelledby="invite-note-title">
      <h2 id="invite-note-title" className="kr-card__title">
        {`${peek.name} зовёт вас в друзья`}
      </h2>
      <p className="pb-body">Друзья видят серии и результаты друг друга.</p>
      {failed ? (
        <p className="kr-error" role="alert">
          {FAILED}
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
          Добавить в друзья
        </Button>
      </div>
    </section>
  );
}

function requestDate(person: Readonly<Person>): string | null {
  return person.at === undefined ? null : `Заявка от ${shortDate(person.at)}`;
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
  return (
    <>
      {invite === null ? null : <InviteNote token={invite} onDone={onInviteDone} />}
      {error ? (
        <p className="kr-error" role="alert">
          {FAILED}
        </p>
      ) : null}
      {lists.incoming.length === 0 ? null : (
        <section className="kr-card" aria-labelledby="incoming-title">
          <h2 id="incoming-title" className="kr-card__title">
            Заявки в друзья
          </h2>
          <ul className="kr-people">
            {lists.incoming.map((person) => (
              <PersonRow key={person.id} person={person} lines={[briefLine(person.brief), requestDate(person)]}>
                <ActionButton
                  label="Принять"
                  main
                  busy={busy}
                  onClick={() => {
                    onAction(person, { accept: true, kind: "respond" });
                  }}
                />
                <ActionButton
                  label="Отклонить"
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
          Друзья
        </h2>
        {lists.friends.length === 0 ? (
          <p className="pb-body pb-muted">
            Друзей пока нет. Позовите друзей ссылкой ниже или откройте профиль игрока по имени в таблице дня.
          </p>
        ) : (
          <ul className="kr-people">
            {lists.friends.map((friend) => (
              <PersonRow key={friend.id} person={friend} lines={[briefLine(friend.brief), streaksLine(friend)]} />
            ))}
          </ul>
        )}
      </section>
      <InviteFriends invite={lists.invite ?? null} />
      {lists.fof.length === 0 ? null : (
        <section className="kr-card" aria-labelledby="fof-title">
          <h2 id="fof-title" className="kr-card__title">
            Друзья друзей
          </h2>
          <ul className="kr-people">
            {lists.fof.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                lines={[`Общие друзья: ${person.via.join(", ")}${person.mutual > person.via.length ? " и другие" : ""}`, briefLine(person.brief)]}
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
            Отправленные заявки
          </h2>
          <ul className="kr-people">
            {lists.outgoing.map((person) => (
              <PersonRow key={person.id} person={person} lines={[briefLine(person.brief), requestDate(person)]}>
                <ActionButton
                  label="Отменить"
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

  let body: ReactElement = <Loader label="Загружаю друзей…" />;
  if (lists === "signed-out") {
    body = (
      <SignedOutNote
        text={
          invite === null
            ? "Друзья видны только тем, кто вошёл в аккаунт."
            : "Вас позвали в друзья. Войдите, чтобы принять приглашение."
        }
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (lists === "failed") {
    body = <p className="pb-body">Список друзей сейчас недоступен. Попробуйте позже.</p>;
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
    <AccountPage caption="Аккаунт" title="Друзья" accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
