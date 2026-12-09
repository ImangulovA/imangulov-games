import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { siteUrl } from "@/lib/account/client";
import { fetchFriends, friendAction } from "@/lib/account/friends";
import type { FriendAction, FriendLists, Person } from "@/lib/account/friends";

import { AccountPage, SignedOutNote } from "./AccountPage";

function PersonName(props: { person: Person }): ReactElement {
  const { person } = props;
  const name = person.name === "" ? "Без имени" : person.name;
  if (!person.profile) {
    return <span className="pb-body">{name}</span>;
  }
  return (
    <Link className="kr-link" to="/u/$pid" params={{ pid: person.id }}>
      {name}
    </Link>
  );
}

interface ListProps {
  title: string;
  people: ReadonlyArray<Person>;
  empty: string | null;
  busy: boolean;
  actions: ReadonlyArray<{ label: string; action: FriendAction; main: boolean }>;
  onAction: (person: Person, action: FriendAction) => void;
}

function PeopleList(props: ListProps): ReactElement | null {
  const { title, people, empty, busy, actions, onAction } = props;
  if (people.length === 0 && empty === null) {
    return null;
  }
  return (
    <section className="kr-card" aria-label={title}>
      <h2 className="kr-card__title">{title}</h2>
      {people.length === 0 ? (
        <p className="pb-body pb-muted">{empty}</p>
      ) : (
        <ul className="kr-people">
          {people.map((person) => (
            <li key={person.id} className="kr-people__row">
              <PersonName person={person} />
              {actions.length === 0 ? null : (
                <div className="kr-row">
                  {actions.map(({ label, action, main }) => (
                    <Button
                      key={label}
                      variant={main ? "secondary" : "ghost"}
                      className={main ? "kr-solid" : undefined}
                      disabled={busy}
                      onClick={() => {
                        onAction(person, action);
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * The player's friends and friend requests: accept or decline incoming ones, cancel sent ones, open a friend's
 * profile. Signed-in players only.
 *
 * @returns The page.
 */
export function FriendsPage(): ReactElement {
  const account = useAccount();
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
      await load();
      setBusy(false);
    })();
  };

  let body: ReactElement = <Loader label="Загружаю друзей…" />;
  if (lists === "signed-out") {
    body = (
      <SignedOutNote
        text="Друзья видны только тем, кто вошёл в аккаунт."
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (lists === "failed") {
    body = <p className="pb-body">Список друзей сейчас недоступен. Попробуйте позже.</p>;
  } else if (lists !== null) {
    body = (
      <>
        {error ? (
          <p className="kr-error" role="alert">
            Не получилось. Попробуйте ещё раз.
          </p>
        ) : null}
        <PeopleList
          title="Заявки в друзья"
          people={lists.incoming}
          empty={null}
          busy={busy}
          actions={[
            { action: { accept: true, kind: "respond" }, label: "Принять", main: true },
            { action: { accept: false, kind: "respond" }, label: "Отклонить", main: false },
          ]}
          onAction={act}
        />
        <PeopleList
          title="Друзья"
          people={lists.friends}
          empty="Друзей пока нет. Профиль игрока открывается по имени в таблице дня."
          busy={busy}
          actions={[]}
          onAction={act}
        />
        <PeopleList
          title="Отправленные заявки"
          people={lists.outgoing}
          empty={null}
          busy={busy}
          actions={[{ action: { kind: "remove" }, label: "Отменить", main: false }]}
          onAction={act}
        />
        <p className="pb-body">
          <a className="kr-link" href={siteUrl("/friends/")}>
            Ссылка-приглашение и серии друзей
          </a>
        </p>
      </>
    );
  }

  return (
    <AccountPage
      caption="Аккаунт"
      title="Друзья"
      accountOpen={accountOpen}
      onAccountOpenChange={setAccountOpen}
    >
      {body}
    </AccountPage>
  );
}
