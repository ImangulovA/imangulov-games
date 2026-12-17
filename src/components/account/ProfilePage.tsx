import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { fetchProfile, friendAction } from "@/lib/account/friends";
import type { FriendAction, Profile, ProfileReply, Relation } from "@/lib/account/friends";
import { compareLines, profileGames, statLines } from "@/lib/account/profile-stats";
import type { ProfileGameStats } from "@/lib/account/profile-stats";
import { hubGame, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

interface Words {
  failed: string;
  tableOf: (game: string, name: string) => string;
  tableBoth: (game: string, name: string) => string;
  you: string;
  yours: string;
  add: string;
  sent: string;
  cancelRequest: string;
  accept: string;
  decline: string;
  friends: string;
  confirmRemove: string;
  cancel: string;
  remove: string;
  comparison: string;
  statistics: string;
  compare: string;
  common: string;
  noResults: string;
  footnote: string;
  loading: string;
  signedOut: string;
  notFound: string;
  unavailable: string;
  player: string;
  caption: string;
}

const WORDS: Record<Lang, Words> = {
  en: {
    accept: "Accept request",
    add: "Add as a friend",
    cancel: "Cancel",
    cancelRequest: "Cancel request",
    caption: "Player profile",
    common: "Only games you both have played.",
    compare: "Compare with me",
    comparison: "Comparison",
    confirmRemove: "Yes, remove",
    decline: "Decline",
    failed: "That did not work. Try again.",
    footnote: "Based on results that reached the day's tables; time only for solved days.",
    friends: "Friends",
    loading: "Loading profile…",
    noResults: "This player has no results in the day's tables yet.",
    notFound: "There is no such profile, or the player has hidden themselves from the tables.",
    player: "Player",
    remove: "Remove from friends",
    sent: "Request sent",
    signedOut: "Player profiles are visible only to signed-in players.",
    statistics: "Statistics",
    tableBoth: (game, name) => `${game}: ${name} and you`,
    tableOf: (game, name) => `${game}: statistics of ${name}`,
    unavailable: "The profile is unavailable now. Try again later.",
    you: "You",
    yours: "This is your profile.",
  },
  ru: {
    accept: "Принять заявку",
    add: "Добавить в друзья",
    cancel: "Отмена",
    cancelRequest: "Отменить заявку",
    caption: "Профиль игрока",
    common: "Только игры, в которые играли вы оба.",
    compare: "Сравнить со мной",
    comparison: "Сравнение",
    confirmRemove: "Да, удалить",
    decline: "Отклонить",
    failed: "Не получилось. Попробуйте ещё раз.",
    footnote: "По результатам, которые попали в таблицы дня; время только у решённых дней.",
    friends: "В друзьях",
    loading: "Загружаю профиль…",
    noResults: "В таблицах дня пока нет результатов игрока.",
    notFound: "Такого профиля нет, или игрок скрыл себя из таблиц.",
    player: "Игрок",
    remove: "Удалить из друзей",
    sent: "Заявка отправлена",
    signedOut: "Профили игроков видны только тем, кто вошёл в аккаунт.",
    statistics: "Статистика",
    tableBoth: (game, name) => `${game}: ${name} и вы`,
    tableOf: (game, name) => `${game}: статистика игрока ${name}`,
    unavailable: "Профиль сейчас недоступен. Попробуйте позже.",
    you: "Вы",
    yours: "Это ваш профиль.",
  },
};

/**
 * One game of a profile: the player's lines, or both players' side by side when comparing.
 *
 * @param props - The game with stats, and the player's name.
 * @returns The table.
 */
export function StatsTable(props: { item: ProfileGameStats; name: string }): ReactElement {
  const { item, name } = props;
  const { game, theirs, mine } = item;
  const { lang } = useLang();
  const words = WORDS[lang];
  const gameName = localGame(hubGame(game.id), lang).name;
  if (mine === null) {
    return (
      <div className="kr-tablewrap">
        <table className="kr-table kr-table--fit">
          <caption className="sr-only">{words.tableOf(gameName, name)}</caption>
          <tbody>
            {statLines(game.id, theirs, false, lang).map((line) => (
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
        <caption className="sr-only">{words.tableBoth(gameName, name)}</caption>
        <thead>
          <tr className="pb-caption pb-muted">
            <td />
            <th scope="col" className="kr-table__num">
              {name}
            </th>
            <th scope="col" className="kr-table__num">
              {words.you}
            </th>
          </tr>
        </thead>
        <tbody>
          {compareLines(game.id, theirs, mine, lang).map((line) => (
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
  const { lang } = useLang();
  const words = WORDS[lang];
  if (state === "self") {
    return <p className="pb-body pb-muted">{words.yours}</p>;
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
          {words.add}
        </Button>
      </div>
    );
  }
  if (state === "sent") {
    return (
      <div className="kr-row">
        <span className="kr-badge">{words.sent}</span>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            onAction({ kind: "remove" });
          }}
        >
          {words.cancelRequest}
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
          {words.accept}
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            onAction({ accept: false, kind: "respond" });
          }}
        >
          {words.decline}
        </Button>
      </div>
    );
  }
  return (
    <div className="kr-row">
      <span className="kr-badge kr-badge--win">{words.friends}</span>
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
            {words.confirmRemove}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setConfirming(false);
            }}
          >
            {words.cancel}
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
          {words.remove}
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
  const { lang } = useLang();
  const words = WORDS[lang];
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
          {words.failed}
        </p>
      ) : null}
      <section className="kr-stack" aria-labelledby="profile-stats-title">
        <div className="kr-row kr-account-page__head">
          <h2 id="profile-stats-title" className="kr-card__title">
            {comparing ? words.comparison : words.statistics}
          </h2>
          {profile.mine === null || common.length === 0 ? null : (
            <Button
              variant="secondary"
              aria-pressed={compare}
              onClick={() => {
                setCompare(!compare);
              }}
            >
              {words.compare}
            </Button>
          )}
        </div>
        {comparing ? (
          <p className="pb-body pb-muted">{words.common}</p>
        ) : null}
        {games.length === 0 ? (
          <p className="pb-body">{words.noResults}</p>
        ) : (
          <ul className="kr-hub__grid kr-profile-games">
            {games.map((item) => (
              <li key={item.game.id} className="kr-card">
                <h3 className="kr-card__title">{localGame(hubGame(item.game.id), lang).name}</h3>
                <StatsTable item={item} name={name} />
              </li>
            ))}
          </ul>
        )}
        <p className="pb-body pb-muted">{words.footnote}</p>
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
  const { lang } = useLang();
  const words = WORDS[lang];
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

  let title = words.player;
  let avatar: ReactElement | undefined;
  let body: ReactElement = <Loader label={words.loading} />;
  if (reply?.kind === "signed-out") {
    body = (
      <SignedOutNote
        text={words.signedOut}
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (reply?.kind === "not-found") {
    body = <p className="pb-body">{words.notFound}</p>;
  } else if (reply?.kind === "failed") {
    body = <p className="pb-body">{words.unavailable}</p>;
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
      caption={words.caption}
      title={title}
      avatar={avatar}
      accountOpen={accountOpen}
      onAccountOpenChange={setAccountOpen}
    >
      {body}
    </AccountPage>
  );
}
