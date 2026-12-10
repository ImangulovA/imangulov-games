import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { fetchProfile, friendAction } from "@/lib/account/friends";
import type { FriendAction, Profile, ProfileReply, Relation } from "@/lib/account/friends";
import { compareLines, profileGames, statLines } from "@/lib/account/profile-stats";
import type { ProfileGameStats } from "@/lib/account/profile-stats";

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

const FAILED = "Не получилось. Попробуйте ещё раз.";

/**
 * One game of a profile: the player's lines, or both players' side by side when comparing.
 *
 * @param props - The game with stats, and the player's name.
 * @returns The table.
 */
export function StatsTable(props: { item: ProfileGameStats; name: string }): ReactElement {
  const { item, name } = props;
  const { game, theirs, mine } = item;
  if (mine === null) {
    return (
      <div className="kr-tablewrap">
        <table className="kr-table kr-table--fit">
          <caption className="sr-only">{`${game.name}: статистика игрока ${name}`}</caption>
          <tbody>
            {statLines(game.id, theirs).map((line) => (
              <tr key={line.label}>
                <th scope="row" className="kr-table__name">
                  {line.label}
                </th>
                <td className="kr-table__num">{line.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="kr-tablewrap">
      <table className="kr-table kr-table--fit">
        <caption className="sr-only">{`${game.name}: ${name} и вы`}</caption>
        <thead>
          <tr className="pb-caption pb-muted">
            <td />
            <th scope="col" className="kr-table__num">
              {name}
            </th>
            <th scope="col" className="kr-table__num">
              Вы
            </th>
          </tr>
        </thead>
        <tbody>
          {compareLines(game.id, theirs, mine).map((line) => (
            <tr key={line.label}>
              <th scope="row" className="kr-table__name">
                {line.label}
              </th>
              <td className="kr-table__num">{line.theirs}</td>
              <td className="kr-table__num">{line.mine}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface FriendButtonsProps {
  state: Relation;
  busy: boolean;
  onAction: (action: FriendAction) => void;
}

function FriendButtons(props: FriendButtonsProps): ReactElement | null {
  const { state, busy, onAction } = props;
  const [confirming, setConfirming] = useState(false);
  if (state === "self") {
    return <p className="pb-body pb-muted">Это ваш профиль.</p>;
  }
  if (state === "none") {
    return (
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          disabled={busy}
          onClick={() => {
            onAction({ kind: "request" });
          }}
        >
          Добавить в друзья
        </Button>
      </div>
    );
  }
  if (state === "sent") {
    return (
      <div className="kr-row">
        <span className="kr-badge">Заявка отправлена</span>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            onAction({ kind: "remove" });
          }}
        >
          Отменить заявку
        </Button>
      </div>
    );
  }
  if (state === "incoming") {
    return (
      <div className="kr-row">
        <Button
          variant="secondary"
          className="kr-solid"
          disabled={busy}
          onClick={() => {
            onAction({ accept: true, kind: "respond" });
          }}
        >
          Принять заявку
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            onAction({ accept: false, kind: "respond" });
          }}
        >
          Отклонить
        </Button>
      </div>
    );
  }
  return (
    <div className="kr-row">
      <span className="kr-badge kr-badge--win">В друзьях</span>
      {confirming ? (
        <>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setConfirming(false);
              onAction({ kind: "remove" });
            }}
          >
            Да, удалить
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setConfirming(false);
            }}
          >
            Отмена
          </Button>
        </>
      ) : (
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setConfirming(true);
          }}
        >
          Удалить из друзей
        </Button>
      )}
    </div>
  );
}

function ProfileBody(props: { profile: Profile; onChange: (next: Profile) => void }): ReactElement {
  const { profile, onChange } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [compare, setCompare] = useState(false);
  const { name } = profile.profile;
  const common = profile.mine === null ? [] : profileGames(profile.stats, profile.mine);
  const comparing = compare && common.length > 0;
  const games = comparing ? common : profileGames(profile.stats, null);

  const act = (action: FriendAction): void => {
    setBusy(true);
    setError(false);
    void (async (): Promise<void> => {
      const state = await friendAction(profile.profile.id, action);
      setBusy(false);
      if (state === null) {
        setError(true);
      } else {
        onChange({ ...profile, state });
      }
    })();
  };

  return (
    <>
      <FriendButtons state={profile.state} busy={busy} onAction={act} />
      {error ? (
        <p className="kr-error" role="alert">
          {FAILED}
        </p>
      ) : null}
      <section className="kr-stack" aria-labelledby="profile-stats-title">
        <div className="kr-row kr-account-page__head">
          <h2 id="profile-stats-title" className="kr-card__title">
            {comparing ? "Сравнение" : "Статистика"}
          </h2>
          {profile.mine === null || common.length === 0 ? null : (
            <Button
              variant="secondary"
              aria-pressed={compare}
              onClick={() => {
                setCompare(!compare);
              }}
            >
              Сравнить со мной
            </Button>
          )}
        </div>
        {comparing ? (
          <p className="pb-body pb-muted">Только игры, в которые играли вы оба.</p>
        ) : null}
        {games.length === 0 ? (
          <p className="pb-body">В таблицах дня пока нет результатов игрока.</p>
        ) : (
          <ul className="kr-hub__grid kr-profile-games">
            {games.map((item) => (
              <li key={item.game.id} className="kr-card">
                <h3 className="kr-card__title">{item.game.name}</h3>
                <StatsTable item={item} name={name} />
              </li>
            ))}
          </ul>
        )}
        <p className="pb-body pb-muted">
          По результатам, которые попали в таблицы дня; время только у решённых дней.
        </p>
      </section>
    </>
  );
}

export interface ProfilePageProps {
  /** Public id of the player. */
  pid: string;
}

/**
 * A player's profile: name, friend button and per-game averages, with «Сравнить со мной». Signed-in visitors only.
 *
 * @param props - The player's public id.
 * @returns The page.
 */
export function ProfilePage(props: ProfilePageProps): ReactElement {
  const { pid } = props;
  const account = useAccount();
  const userId = account.user?.id ?? null;
  const [reply, setReply] = useState<ProfileReply | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    let live = true;
    setReply(null);
    void (async (): Promise<void> => {
      const next = await fetchProfile(pid);
      if (live) {
        setReply(next);
      }
    })();
    return (): void => {
      live = false;
    };
  }, [pid, userId]);

  let title = "Игрок";
  let avatar: ReactElement | undefined;
  let body: ReactElement = <Loader label="Загружаю профиль…" />;
  if (reply?.kind === "signed-out") {
    body = (
      <SignedOutNote
        text="Профили игроков видны только тем, кто вошёл в аккаунт."
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (reply?.kind === "not-found") {
    body = <p className="pb-body">Такого профиля нет, или игрок скрыл себя из таблиц.</p>;
  } else if (reply?.kind === "failed") {
    body = <p className="pb-body">Профиль сейчас недоступен. Попробуйте позже.</p>;
  } else if (reply?.kind === "ok") {
    title = reply.profile.profile.name;
    avatar = <Avatar name={title} pid={reply.profile.profile.id} version={reply.profile.profile.avatar} size="lg" />;
    body = (
      <ProfileBody
        profile={reply.profile}
        onChange={(next) => {
          setReply({ kind: "ok", profile: next });
        }}
      />
    );
  }

  return (
    <AccountPage
      caption="Профиль игрока"
      title={title}
      avatar={avatar}
      accountOpen={accountOpen}
      onAccountOpenChange={setAccountOpen}
    >
      {body}
    </AccountPage>
  );
}
