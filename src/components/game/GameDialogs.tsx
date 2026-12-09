import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { SubmitEvent, ReactElement } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/design-system/reading-room/Button";
import { displayName, sendSignInLink, signInWithGoogle, siteUrl } from "@/lib/account/client";
import type { AccountState } from "@/lib/account/client";
import type { EmailPrefs } from "@/lib/account/friends";

import { RulesList } from "./RulesList";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

interface DialogProps {
  /** Whether the dialog is open. */
  open: boolean;
  /** Closes the dialog. */
  onClose: () => void;
}

function Shell(
  props: DialogProps & { title: string; description: string; children: ReactElement },
): ReactElement {
  const { open, onClose, title, description, children } = props;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="pb-root kr-dialog">
        <DialogHeader>
          <DialogTitle className="kr-dialog__title">{title}</DialogTitle>
          <DialogDescription className="pb-body pb-muted">{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Rules of the game, opened from the header.
 *
 * @param props - Dialog state and the number of articles.
 * @returns The dialog.
 */
export function RulesDialog(props: DialogProps & { total: number }): ReactElement {
  return (
    <Shell {...props} title="Как играть" description="Одна игра в день, одна попытка на статью.">
      <RulesList total={props.total} />
    </Shell>
  );
}

function GoogleLogo(): ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

type Sending = "idle" | "sending" | "sent" | "failed";

function SentNote({
  to,
  resent,
  busy,
  onResend,
  onOther,
}: {
  to: string;
  resent: boolean;
  busy: boolean;
  onResend: () => void;
  onOther: () => void;
}): ReactElement {
  return (
    <div className="kr-stack">
      <p className="pb-body" role="status">
        Проверьте почту: мы отправили ссылку для входа на <strong>{to}</strong>.
      </p>
      <p className="pb-body pb-muted">
        {resent ? "Отправили ещё раз. " : ""}Письмо придёт в течение минуты. Нет письма? Загляните в
        «Спам». Ссылка действует 15 минут.
      </p>
      <Button variant="secondary" fullWidth disabled={busy} onClick={onResend}>
        Отправить ещё раз
      </Button>
      <Button variant="ghost" onClick={onOther}>
        Другой адрес
      </Button>
    </div>
  );
}

function SignInForm(): ReactElement {
  const [email, setEmail] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [sending, setSending] = useState<Sending>("idle");
  const [resent, setResent] = useState(false);

  const request = (to: string, again: boolean): void => {
    setSending("sending");
    void (async (): Promise<void> => {
      const ok = await sendSignInLink(to);
      setSending(ok ? "sent" : "failed");
      setResent(ok && again);
    })();
  };

  const send = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = email.trim();
    if (EMAIL.test(value)) {
      setEmail(value);
      request(value, false);
    } else {
      setInvalid(true);
    }
  };

  if (sending === "sent" || (sending === "sending" && resent)) {
    return (
      <SentNote
        to={email}
        resent={resent}
        busy={sending === "sending"}
        onResend={() => {
          request(email, true);
        }}
        onOther={() => {
          setSending("idle");
          setResent(false);
        }}
      />
    );
  }

  return (
    <div className="kr-stack">
      <button type="button" className="kr-google" onClick={signInWithGoogle}>
        <GoogleLogo />
        Войти через Google
      </button>
      <form className="kr-field" onSubmit={send} noValidate>
        <label className="pb-caption" htmlFor="signin-email">
          Или по почте
        </label>
        <input
          id="signin-email"
          className="kr-input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="вы@example.com"
          value={email}
          aria-invalid={invalid}
          aria-describedby={invalid ? "signin-email-error" : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setInvalid(false);
          }}
        />
        {invalid ? (
          <p id="signin-email-error" className="kr-error" role="alert">
            Введите адрес почты, например вы@example.com.
          </p>
        ) : null}
        {sending === "failed" ? (
          <p className="kr-error" role="alert">
            Не получилось отправить. Попробуйте позже.
          </p>
        ) : null}
        <Button type="submit" fullWidth disabled={sending === "sending"}>
          Прислать ссылку
        </Button>
      </form>
    </div>
  );
}

export interface AccountDialogProps extends DialogProps {
  /** The player's account. */
  account: AccountState;
  /** Signs the player out. */
  onSignOut: () => void;
}

/**
 * Sign-in for a signed-out player (Google or a link by mail, through the accounts API), account menu for a
 * signed-in one, with the personal cabinet of the original site, the friends page and the player's own profile.
 *
 * @param props - Dialog props.
 * @returns The dialog.
 */
export function AccountDialog(props: AccountDialogProps): ReactElement {
  const { account, onSignOut } = props;
  if (account.user === null) {
    return (
      <Shell
        {...props}
        title="Войти"
        description="История и серии сохранятся на всех ваших устройствах."
      >
        <SignInForm />
      </Shell>
    );
  }
  return (
    <Shell {...props} title="Аккаунт" description={`Вы вошли как ${displayName(account)}.`}>
      <div className="kr-stack">
        <p className="pb-body">Прогресс и серии сохраняются на всех ваших устройствах.</p>
        <div className="kr-links">
          <a className="kr-link" href={siteUrl("/account/")}>
            Личный кабинет
          </a>
          <Link className="kr-link" to="/u/friends">
            Друзья
          </Link>
          {account.publicId === null ? null : (
            <Link className="kr-link" to="/u/$pid" params={{ pid: account.publicId }}>
              Мой профиль
            </Link>
          )}
        </div>
        <Button variant="secondary" onClick={onSignOut}>
          Выйти
        </Button>
      </div>
    </Shell>
  );
}

export interface EmailConsentDialogProps extends DialogProps {
  /** Saves what the player allowed. */
  onSave: (prefs: EmailPrefs) => void;
  /** «Не сейчас»: the dialog is not shown again. */
  onLater: () => void;
  /** Whether saving is in progress. */
  busy: boolean;
}

/**
 * One-time question to a signed-in player about which emails they want; both boxes start unchecked.
 *
 * @param props - Dialog state and the answers.
 * @returns The dialog.
 */
export function EmailConsentDialog(props: EmailConsentDialogProps): ReactElement {
  const { onSave, onLater, busy } = props;
  const [friend, setFriend] = useState(false);
  const [newDay, setNewDay] = useState(false);
  return (
    <Shell
      {...props}
      onClose={onLater}
      title="Письма от нас"
      description="Мы не присылали вам писем и не будем присылать без вашего разрешения."
    >
      <div className="kr-stack">
        <fieldset className="kr-field kr-checks">
          <legend className="pb-body">О чём можно написать:</legend>
          <label className="kr-check">
            <input
              type="checkbox"
              checked={friend}
              onChange={(event) => {
                setFriend(event.target.checked);
              }}
            />
            <span className="pb-body">Когда меня добавили в друзья</span>
          </label>
          <label className="kr-check">
            <input
              type="checkbox"
              checked={newDay}
              onChange={(event) => {
                setNewDay(event.target.checked);
              }}
            />
            <span className="pb-body">Когда вышел новый день в моих играх</span>
          </label>
        </fieldset>
        <div className="kr-row">
          <Button
            variant="secondary"
            className="kr-solid"
            disabled={busy}
            onClick={() => {
              onSave({ friend, newDay });
            }}
          >
            Сохранить
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onLater}>
            Не сейчас
          </Button>
        </div>
      </div>
    </Shell>
  );
}

export interface SignUpNudgeDialogProps extends DialogProps {
  /** Opens sign-in. */
  onSignIn: () => void;
}

/**
 * One-time invitation for a player without an account, after a finished day.
 *
 * @param props - Dialog state and the sign-in action.
 * @returns The dialog.
 */
export function SignUpNudgeDialog(props: SignUpNudgeDialogProps): ReactElement {
  const { onSignIn, onClose } = props;
  return (
    <Shell
      {...props}
      title="Аккаунт"
      description="С аккаунтом можно добавлять друзей, сравнивать результаты и играть на разных устройствах."
    >
      <div className="kr-row">
        <Button variant="secondary" className="kr-solid" onClick={onSignIn}>
          Войти
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Не сейчас
        </Button>
      </div>
    </Shell>
  );
}
