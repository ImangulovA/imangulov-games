import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { SHORTLIST_WORDS, ShortlistChecks } from "@/components/hub/Shortlist";
import { track } from "@/lib/analytics";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { usePlayer } from "@/hooks/use-player";
import { sendSignInLink, signInWithGoogle, signOutAccount } from "@/lib/account/client";
import { saveEmailPrefs } from "@/lib/account/friends";
import {
  deleteAccount,
  deviceLabel,
  fetchMe,
  revokeSession,
  saveAvatar,
  saveHidden,
  saveName,
  unlinkIdentity,
} from "@/lib/account/settings";
import type { MeFull } from "@/lib/account/settings";
import { shortDate } from "@/lib/account/words";
import { withKrillionerDays } from "@/components/games/krillioner/hub-days";
import { emptyProgress, loadProgress } from "@/lib/games/progress";
import { HUB_GAMES, localGame } from "@/lib/hub/games";
import {
  loadShortlistPrefs,
  playedDaysOfGame,
  playedEnough,
  saveShortlistPrefs,
  shortlistOf,
  withPicked,
} from "@/lib/hub/shortlist";
import type { ShortlistPrefs } from "@/lib/hub/shortlist";
import { EN_GAMES } from "@/lib/lang";
import type { Lang } from "@/lib/lang";

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

interface Words {
  failed: string;
  errors: Record<string, string>;
  nameTitle: string;
  name: string;
  save: string;
  saved: string;
  avatarTitle: string;
  upload: string;
  replace: string;
  remove: string;
  avatarNote: string;
  gamesNote: string;
  privacyTitle: string;
  hide: string;
  mailFriend: string;
  mailNewDay: string;
  profileLead: string;
  open: string;
  providers: Record<string, string>;
  signInTitle: string;
  unlink: string;
  linkGoogle: string;
  mail: string;
  mailPlaceholder: string;
  linkMail: string;
  linkSent: string;
  devicesTitle: string;
  thisDevice: string;
  lastSeen: (date: string) => string;
  signOutThere: string;
  signOut: string;
  signOutAll: string;
  dataTitle: string;
  download: string;
  downloadRest: string;
  deleteLabel: (word: string) => string;
  deleteButton: string;
  loading: string;
  signedOut: string;
  unavailable: string;
  caption: string;
  title: string;
}

const WORDS: Record<Lang, Words> = {
  en: {
    avatarNote: "Any picture will do: it is cropped to a centred square. Everyone sees the avatar in the day's tables and in the account menu.",
    avatarTitle: "Avatar",
    caption: "Account",
    dataTitle: "Data",
    deleteButton: "Delete account",
    deleteLabel: (word) =>
      `Delete account: results, friends and progress are erased for good. To confirm, type ${word}.`,
    devicesTitle: "Devices",
    download: "Download my data",
    downloadRest: " (JSON: profile, results, friends, progress).",
    errors: {
      "bad-file": "This does not look like a picture. Choose a JPEG, PNG, WebP or GIF file.",
      bad_name: "The name must be 1 to 40 characters.",
      last_identity: "This is your last sign-in method: without it you could not get into the account. Link another one first.",
    },
    failed: "That did not work. Try again.",
    gamesNote: "After you save, the home page shows only the ticked games (the «Show all games» button brings the rest back). The list is kept in this browser.",
    hide: "Do not show me in the day's tables",
    lastSeen: (date) => `Last signed in ${date}`,
    linkGoogle: "Link Google",
    linkMail: "Link email",
    linkSent: "Email sent: open the link in it and the address will be linked.",
    loading: "Loading settings…",
    mail: "Email",
    mailFriend: "Email me when someone adds me as a friend",
    mailNewDay: "Email me when a new day comes out in my games",
    mailPlaceholder: "email@example.com",
    name: "Name",
    nameTitle: "Name in the tables",
    open: "open",
    privacyTitle: "Visibility and emails",
    profileLead: "Your profile as others see it: ",
    providers: { email: "Email", google: "Google" },
    remove: "Remove",
    replace: "Replace",
    save: "Save",
    saved: "Saved",
    signInTitle: "Sign-in methods",
    signOut: "Sign out",
    signOutAll: "Sign out on all devices",
    signOutThere: "Sign out there",
    signedOut: "Settings are only for signed-in players.",
    thisDevice: "This device",
    title: "Settings",
    unavailable: "Settings are unavailable now. Try again later.",
    unlink: "Unlink",
    upload: "Upload a picture",
  },
  ru: {
    avatarNote: "Подойдёт любая картинка: её обрежем до квадрата по центру. Аватар видят все в таблицах дня и в меню аккаунта.",
    avatarTitle: "Аватар",
    caption: "Аккаунт",
    dataTitle: "Данные",
    deleteButton: "Удалить аккаунт",
    deleteLabel: (word) =>
      `Удалить аккаунт: результаты, друзья и прогресс сотрутся навсегда. Для подтверждения введите ${word}.`,
    devicesTitle: "Устройства",
    download: "Скачать мои данные",
    downloadRest: " (JSON: профиль, результаты, друзья, прогресс).",
    errors: {
      "bad-file": "Это не похоже на картинку. Выберите файл JPEG, PNG, WebP или GIF.",
      bad_name: "Имя должно быть от 1 до 40 символов.",
      last_identity: "Это последний способ входа: без него в аккаунт не попасть. Сначала привяжите другой.",
    },
    failed: "Не получилось. Попробуйте ещё раз.",
    gamesNote: "После сохранения на главной останутся только отмеченные игры (вернуть остальные: кнопка «Показать все игры»). Список хранится в этом браузере.",
    hide: "Не показывать меня в таблицах дня",
    lastSeen: (date) => `Был вход ${date}`,
    linkGoogle: "Привязать Google",
    linkMail: "Привязать почту",
    linkSent: "Письмо отправлено: откройте ссылку из него, и почта привяжется.",
    loading: "Загружаю настройки…",
    mail: "Почта",
    mailFriend: "Письмо, когда меня добавили в друзья",
    mailNewDay: "Письмо, когда выходит новый день в моих играх",
    mailPlaceholder: "почта@пример.рф",
    name: "Имя",
    nameTitle: "Имя в таблицах",
    open: "открыть",
    privacyTitle: "Видимость и письма",
    profileLead: "Ваш профиль, каким его видят другие: ",
    providers: { email: "Почта", google: "Google" },
    remove: "Убрать",
    replace: "Заменить",
    save: "Сохранить",
    saved: "Сохранено",
    signInTitle: "Способы входа",
    signOut: "Выйти",
    signOutAll: "Выйти на всех устройствах",
    signOutThere: "Выйти на нём",
    signedOut: "Настройки есть только у тех, кто вошёл в аккаунт.",
    thisDevice: "Это устройство",
    title: "Настройки",
    unavailable: "Настройки сейчас недоступны. Попробуйте позже.",
    unlink: "Отвязать",
    upload: "Загрузить картинку",
  },
};

const NAME_MAX = 40;
const CONFIRM_WORD = "DELETE";

function errorText(code: string | null, words: Readonly<Words>): string | null {
  if (code === null) {
    return null;
  }
  return Object.entries(words.errors).find(([key]) => key === code)?.[1] ?? words.failed;
}

function ErrorNote(props: { code: string | null }): ReactElement | null {
  const { lang } = useLang();
  const text = errorText(props.code, WORDS[lang]);
  return text === null ? null : (
    <p className="kr-error" role="alert">
      {text}
    </p>
  );
}

function Section(props: { id: string; title: string; children: React.ReactNode }): ReactElement {
  return (
    <section className="kr-card" aria-labelledby={props.id}>
      <h2 id={props.id} className="kr-card__title">
        {props.title}
      </h2>
      {props.children}
    </section>
  );
}

interface PartProps {
  me: MeFull;
  reload: () => Promise<void>;
}

function NamePart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const [name, setName] = useState(me.user.name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const { lang } = useLang();
  const words = WORDS[lang];
  return (
    <Section id="name-title" title={words.nameTitle}>
      <form
        className="kr-row"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          setSaved(false);
          void (async (): Promise<void> => {
            const code = await saveName(name.trim());
            setBusy(false);
            setError(code);
            setSaved(code === null);
            await reload();
          })();
        }}
      >
        <label className="sr-only" htmlFor="settings-name">
          {words.name}
        </label>
        <input
          id="settings-name"
          className="kr-input"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          onChange={(event) => {
            setName(event.target.value);
            setSaved(false);
          }}
        />
        <Button type="submit" variant="secondary" className="kr-solid" disabled={busy || name.trim() === ""}>
          {words.save}
        </Button>
        <span className="pb-body pb-muted" role="status">
          {saved ? words.saved : null}
        </span>
      </form>
      <ErrorNote code={error} />
    </Section>
  );
}

function AvatarPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const input = useRef<HTMLInputElement>(null);
  const { lang } = useLang();
  const words = WORDS[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = (file: Blob | null): void => {
    setBusy(true);
    setError(null);
    void (async (): Promise<void> => {
      setError(await saveAvatar(file));
      await reload();
      setBusy(false);
    })();
  };
  return (
    <Section id="avatar-title" title={words.avatarTitle}>
      <div className="kr-row">
        <Avatar name={me.user.name ?? ""} pid={me.publicId} version={me.avatar} size="lg" />
        <input
          ref={input}
          id="settings-avatar"
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            event.target.value = "";
            if (file !== null) {
              run(file);
            }
          }}
        />
        <Button
          variant="secondary"
          className="kr-solid"
          disabled={busy}
          onClick={() => {
            input.current?.click();
          }}
        >
          {me.avatar === null ? words.upload : words.replace}
        </Button>
        {me.avatar === null ? null : (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              run(null);
            }}
          >
            {words.remove}
          </Button>
        )}
      </div>
      <p className="kr-meta">{words.avatarNote}</p>
      <ErrorNote code={error} />
    </Section>
  );
}

function PrivacyPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { lang } = useLang();
  const words = WORDS[lang];
  const prefs = me.emailPrefs ?? { friend: false, newDay: false };
  const run = (work: () => Promise<string | null>): void => {
    setBusy(true);
    setError(null);
    void (async (): Promise<void> => {
      setError(await work());
      await reload();
      setBusy(false);
    })();
  };
  const savePrefs = (next: { friend: boolean; newDay: boolean }): void => {
    run(async () => ((await saveEmailPrefs(next)) ? null : "failed"));
  };
  return (
    <Section id="privacy-title" title={words.privacyTitle}>
      <label className="kr-check">
        <input
          type="checkbox"
          checked={me.hideInResults}
          disabled={busy}
          onChange={(event) => {
            const hide = event.target.checked;
            run(() => saveHidden(hide));
          }}
        />
        <span className="pb-body">{words.hide}</span>
      </label>
      <label className="kr-check">
        <input
          type="checkbox"
          checked={prefs.friend}
          disabled={busy}
          onChange={(event) => {
            savePrefs({ ...prefs, friend: event.target.checked });
          }}
        />
        <span className="pb-body">{words.mailFriend}</span>
      </label>
      <label className="kr-check">
        <input
          type="checkbox"
          checked={prefs.newDay}
          disabled={busy}
          onChange={(event) => {
            savePrefs({ ...prefs, newDay: event.target.checked });
          }}
        />
        <span className="pb-body">{words.mailNewDay}</span>
      </label>
      {me.publicId === null || me.hideInResults ? null : (
        <p className="pb-body">
          {words.profileLead}
          <Link className="kr-link" to="/u/$pid" params={{ pid: me.publicId }}>
            {words.open}
          </Link>
        </p>
      )}
      <ErrorNote code={error} />
    </Section>
  );
}

/**
 * «Мои игры»: the same checklist as on the hub, kept in this browser like the hub's.
 *
 * @returns The section.
 */
function GamesPart(): ReactElement {
  const { lang } = useLang();
  const words = WORDS[lang];
  const shortWords = SHORTLIST_WORDS[lang];
  const { player } = usePlayer();
  const games = lang === "en" ? HUB_GAMES.filter((game) => EN_GAMES.has(game.id)) : HUB_GAMES;
  const [progress, setProgress] = useState(emptyProgress);
  const [prefs, setPrefs] = useState<ShortlistPrefs | null>(null);
  const [ticked, setTicked] = useState<Array<string> | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    // Days only count here, so the language of the money in the summaries does not matter.
    setProgress(withKrillionerDays(loadProgress(), "ru"));
    setPrefs(loadShortlistPrefs());
  }, []);
  const auto =
    player === null ? [] : playedEnough(games, (game) => playedDaysOfGame(game, player, progress));
  // Until the player changes a tick, show «Мои игры» as the hub has them.
  const shown = ticked ?? (prefs === null || player === null ? null : shortlistOf(games, auto, prefs));
  return (
    <Section id="games-title" title={shortWords.editTitle}>
      <p className="pb-body">{shortWords.editDescription}</p>
      {shown === null || prefs === null ? null : (
        <>
          <ShortlistChecks
            lang={lang}
            games={games.map((game) => localGame(game, lang))}
            ticked={shown}
            onChange={(next) => {
              setTicked(next);
              setSaved(false);
            }}
          />
          <div className="kr-row">
            <Button
              variant="secondary"
              className="kr-solid"
              disabled={shown.length === 0}
              onClick={() => {
                const next = { ...withPicked(prefs, games, auto, shown), on: true };
                track("my_games_saved", {
                  count: shown.length,
                  from: "settings",
                  games: [...shown].toSorted().join(","),
                  total: games.length,
                });
                saveShortlistPrefs(next);
                setPrefs(next);
                setTicked(null);
                setSaved(true);
              }}
            >
              {words.save}
            </Button>
            <span className="pb-body pb-muted" role="status">
              {saved ? words.saved : null}
            </span>
          </div>
        </>
      )}
      <p className="kr-meta">{words.gamesNote}</p>
    </Section>
  );
}

function SignInPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { lang } = useLang();
  const words = WORDS[lang];
  const has = (provider: string): boolean => me.identities.some((each) => each.provider === provider);
  return (
    <Section id="signin-title" title={words.signInTitle}>
      <ul className="kr-people">
        {me.identities.map((identity) => (
          <li key={`${identity.provider}-${identity.email ?? ""}`} className="kr-people__row">
            <span className="pb-body">
              {Object.entries(words.providers).find(([key]) => key === identity.provider)?.[1] ??
                identity.provider}
              {identity.email === null ? null : (
                <span className="pb-muted">{` · ${identity.email}`}</span>
              )}
            </span>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                setError(null);
                void (async (): Promise<void> => {
                  setError(await unlinkIdentity(identity.provider));
                  await reload();
                  setBusy(false);
                })();
              }}
            >
              {words.unlink}
            </Button>
          </li>
        ))}
      </ul>
      {has("google") ? null : (
        <div className="kr-row">
          <Button
            variant="secondary"
            onClick={() => {
              signInWithGoogle(true);
            }}
          >
            {words.linkGoogle}
          </Button>
        </div>
      )}
      {has("email") ? null : (
        <form
          className="kr-row"
          onSubmit={(event) => {
            event.preventDefault();
            setBusy(true);
            setError(null);
            void (async (): Promise<void> => {
              const ok = await sendSignInLink(email.trim(), true);
              setBusy(false);
              setSent(ok);
              setError(ok ? null : "failed");
            })();
          }}
        >
          <label className="sr-only" htmlFor="settings-email">
            {words.mail}
          </label>
          <input
            id="settings-email"
            className="kr-input"
            type="email"
            placeholder={words.mailPlaceholder}
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setSent(false);
            }}
          />
          <Button type="submit" variant="secondary" disabled={busy || !email.includes("@")}>
            {words.linkMail}
          </Button>
        </form>
      )}
      {sent ? <p className="pb-body">{words.linkSent}</p> : null}
      <ErrorNote code={error} />
    </Section>
  );
}

function DevicesPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { lang } = useLang();
  const words = WORDS[lang];
  const now = Date.now();
  return (
    <Section id="devices-title" title={words.devicesTitle}>
      <ul className="kr-people">
        {me.sessions.map((session) => (
          <li key={session.id} className="kr-people__row">
            <span className="kr-person__text">
              <span className="pb-body">{deviceLabel(session.userAgent, lang)}</span>
              <span className="kr-person__meta">
                {session.current ? words.thisDevice : words.lastSeen(shortDate(session.lastSeen, now, lang))}
              </span>
            </span>
            {session.current ? null : (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  setError(null);
                  void (async (): Promise<void> => {
                    setError(await revokeSession(session.id));
                    await reload();
                    setBusy(false);
                  })();
                }}
              >
                {words.signOutThere}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <div className="kr-row">
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void (async (): Promise<void> => {
              await signOutAccount();
              void navigate({ to: "/" });
            })();
          }}
        >
          {words.signOut}
        </Button>
        {me.sessions.length > 1 ? (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void (async (): Promise<void> => {
                await signOutAccount(true);
                void navigate({ to: "/" });
              })();
            }}
          >
            {words.signOutAll}
          </Button>
        ) : null}
      </div>
      <ErrorNote code={error} />
    </Section>
  );
}

function DataPart(): ReactElement {
  const { lang } = useLang();
  const words = WORDS[lang];
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Section id="data-title" title={words.dataTitle}>
      <p className="pb-body">
        <a className="kr-link" href="/api/export" download="games-account.json">
          {words.download}
        </a>
        {words.downloadRest}
      </p>
      <form
        className="kr-stack"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          void (async (): Promise<void> => {
            const code = await deleteAccount();
            setBusy(false);
            if (code === null) {
              void navigate({ to: "/" });
            } else {
              setError(code);
            }
          })();
        }}
      >
        <label className="pb-body" htmlFor="settings-delete">
          {words.deleteLabel(CONFIRM_WORD)}
        </label>
        <div className="kr-row">
          <input
            id="settings-delete"
            className="kr-input"
            value={confirm}
            autoComplete="off"
            onChange={(event) => {
              setConfirm(event.target.value);
            }}
          />
          <Button type="submit" variant="ghost" className="kr-danger" disabled={busy || confirm !== CONFIRM_WORD}>
            {words.deleteButton}
          </Button>
        </div>
      </form>
      <ErrorNote code={error} />
    </Section>
  );
}

/**
 * Account settings, everything of the old personal cabinet that is not game stats: name, avatar, visibility and
 * emails, «Мои игры», sign-in methods, devices, data export and deletion. Signed-in players only.
 *
 * @returns The page.
 */
export function SettingsPage(): ReactElement {
  const account = useAccount();
  const { lang } = useLang();
  const words = WORDS[lang];
  const userId = account.user?.id ?? null;
  const [me, setMe] = useState<MeFull | "signed-out" | "failed" | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const reload = useCallback(async (): Promise<void> => {
    setMe((await fetchMe()) ?? "failed");
  }, []);
  useEffect(() => {
    void reload();
  }, [reload, userId]);

  let body: ReactElement = <Loader label={words.loading} />;
  if (me === "signed-out") {
    body = (
      <SignedOutNote
        text={words.signedOut}
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (me === "failed") {
    body = <p className="pb-body">{words.unavailable}</p>;
  } else if (me !== null) {
    body = (
      <>
        <NamePart me={me} reload={reload} />
        <AvatarPart me={me} reload={reload} />
        <PrivacyPart me={me} reload={reload} />
        <GamesPart />
        <SignInPart me={me} reload={reload} />
        <DevicesPart me={me} reload={reload} />
        <DataPart />
      </>
    );
  }

  return (
    <AccountPage caption={words.caption} title={words.title} accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
