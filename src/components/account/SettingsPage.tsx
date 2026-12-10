import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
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

import { AccountPage, SignedOutNote } from "./AccountPage";
import { Avatar } from "./Avatar";

const FAILED = "Не получилось. Попробуйте ещё раз.";
const NAME_MAX = 40;
const CONFIRM_WORD = "DELETE";

const ERRORS = {
  "bad-file": "Это не похоже на картинку. Выберите файл JPEG, PNG, WebP или GIF.",
  bad_name: "Имя должно быть от 1 до 40 символов.",
  last_identity: "Это последний способ входа: без него в аккаунт не попасть. Сначала привяжите другой.",
} satisfies Record<string, string>;

function errorText(code: string | null): string | null {
  if (code === null) {
    return null;
  }
  return Object.entries(ERRORS).find(([key]) => key === code)?.[1] ?? FAILED;
}

function ErrorNote(props: { code: string | null }): ReactElement | null {
  const text = errorText(props.code);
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
  return (
    <Section id="name-title" title="Имя в таблицах">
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
          Имя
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
          Сохранить
        </Button>
        <span className="pb-body pb-muted" role="status">
          {saved ? "Сохранено" : null}
        </span>
      </form>
      <ErrorNote code={error} />
    </Section>
  );
}

function AvatarPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const input = useRef<HTMLInputElement>(null);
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
    <Section id="avatar-title" title="Аватар">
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
          {me.avatar === null ? "Загрузить картинку" : "Заменить"}
        </Button>
        {me.avatar === null ? null : (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              run(null);
            }}
          >
            Убрать
          </Button>
        )}
      </div>
      <p className="kr-meta">
        Подойдёт любая картинка: её обрежем до квадрата по центру. Аватар видят все в таблицах дня и в меню аккаунта.
      </p>
      <ErrorNote code={error} />
    </Section>
  );
}

function PrivacyPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    <Section id="privacy-title" title="Видимость и письма">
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
        <span className="pb-body">Не показывать меня в таблицах дня</span>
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
        <span className="pb-body">Письмо, когда меня добавили в друзья</span>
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
        <span className="pb-body">Письмо, когда выходит новый день в моих играх</span>
      </label>
      {me.publicId === null || me.hideInResults ? null : (
        <p className="pb-body">
          {"Ваш профиль, каким его видят другие: "}
          <Link className="kr-link" to="/u/$pid" params={{ pid: me.publicId }}>
            открыть
          </Link>
        </p>
      )}
      <ErrorNote code={error} />
    </Section>
  );
}

const PROVIDERS = { email: "Почта", google: "Google" } satisfies Record<string, string>;

function SignInPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const has = (provider: string): boolean => me.identities.some((each) => each.provider === provider);
  return (
    <Section id="signin-title" title="Способы входа">
      <ul className="kr-people">
        {me.identities.map((identity) => (
          <li key={`${identity.provider}-${identity.email ?? ""}`} className="kr-people__row">
            <span className="pb-body">
              {Object.entries(PROVIDERS).find(([key]) => key === identity.provider)?.[1] ?? identity.provider}
              {identity.email === null ? null : <span className="pb-muted">{` · ${identity.email}`}</span>}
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
              Отвязать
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
            Привязать Google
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
            Почта
          </label>
          <input
            id="settings-email"
            className="kr-input"
            type="email"
            placeholder="почта@пример.рф"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setSent(false);
            }}
          />
          <Button type="submit" variant="secondary" disabled={busy || !email.includes("@")}>
            Привязать почту
          </Button>
        </form>
      )}
      {sent ? <p className="pb-body">Письмо отправлено: откройте ссылку из него, и почта привяжется.</p> : null}
      <ErrorNote code={error} />
    </Section>
  );
}

function DevicesPart(props: PartProps): ReactElement {
  const { me, reload } = props;
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const now = Date.now();
  return (
    <Section id="devices-title" title="Устройства">
      <ul className="kr-people">
        {me.sessions.map((session) => (
          <li key={session.id} className="kr-people__row">
            <span className="kr-person__text">
              <span className="pb-body">{deviceLabel(session.userAgent)}</span>
              <span className="kr-person__meta">
                {session.current ? "Это устройство" : `Был вход ${shortDate(session.lastSeen, now)}`}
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
                Выйти на нём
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
          Выйти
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
            Выйти на всех устройствах
          </Button>
        ) : null}
      </div>
      <ErrorNote code={error} />
    </Section>
  );
}

function DataPart(): ReactElement {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Section id="data-title" title="Данные">
      <p className="pb-body">
        <a className="kr-link" href="/api/export" download="games-account.json">
          Скачать мои данные
        </a>
        {" (JSON: профиль, результаты, друзья, прогресс)."}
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
          {`Удалить аккаунт: результаты, друзья и прогресс сотрутся навсегда. Для подтверждения введите ${CONFIRM_WORD}.`}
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
            Удалить аккаунт
          </Button>
        </div>
      </form>
      <ErrorNote code={error} />
    </Section>
  );
}

/**
 * Account settings, everything of the old personal cabinet that is not game stats: name, avatar, visibility and
 * emails, sign-in methods, devices, data export and deletion. Signed-in players only.
 *
 * @returns The page.
 */
export function SettingsPage(): ReactElement {
  const account = useAccount();
  const userId = account.user?.id ?? null;
  const [me, setMe] = useState<MeFull | "signed-out" | "failed" | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const reload = useCallback(async (): Promise<void> => {
    setMe((await fetchMe()) ?? "failed");
  }, []);
  useEffect(() => {
    void reload();
  }, [reload, userId]);

  let body: ReactElement = <Loader label="Загружаю настройки…" />;
  if (me === "signed-out") {
    body = (
      <SignedOutNote
        text="Настройки есть только у тех, кто вошёл в аккаунт."
        onSignIn={() => {
          setAccountOpen(true);
        }}
      />
    );
  } else if (me === "failed") {
    body = <p className="pb-body">Настройки сейчас недоступны. Попробуйте позже.</p>;
  } else if (me !== null) {
    body = (
      <>
        <NamePart me={me} reload={reload} />
        <AvatarPart me={me} reload={reload} />
        <PrivacyPart me={me} reload={reload} />
        <SignInPart me={me} reload={reload} />
        <DevicesPart me={me} reload={reload} />
        <DataPart />
      </>
    );
  }

  return (
    <AccountPage caption="Аккаунт" title="Настройки" accountOpen={accountOpen} onAccountOpenChange={setAccountOpen}>
      {body}
    </AccountPage>
  );
}
