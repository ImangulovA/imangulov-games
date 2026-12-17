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
import { useLang } from "@/hooks/use-lang";
import { displayName, sendSignInLink, signInWithGoogle } from "@/lib/account/client";
import type { AccountState } from "@/lib/account/client";
import type { EmailPrefs } from "@/lib/account/friends";
import type { Lang } from "@/lib/lang";

import { RulesList } from "./RulesList";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

interface SignInWords {
  checkMail: string;
  resentPrefix: string;
  sentRest: string;
  resend: string;
  otherAddress: string;
  google: string;
  orByMail: string;
  placeholder: string;
  invalidEmail: string;
  failed: string;
  sendLink: string;
}

interface AccountWords {
  signIn: string;
  signInDescription: string;
  account: string;
  signedInAs: (name: string) => string;
  progress: string;
  stats: string;
  friends: string;
  settings: string;
  signOut: string;
  emailsTitle: string;
  emailsDescription: string;
  emailsLegend: string;
  emailsFriend: string;
  emailsNewDay: string;
  save: string;
  notNow: string;
  nudgeDescription: string;
}

const SIGN_IN_WORDS: Record<Lang, SignInWords> = {
  en: {
    checkMail: "Check your email: we sent a sign-in link to",
    failed: "Could not send it. Try again later.",
    google: "Sign in with Google",
    invalidEmail: "Enter an email address, for example you@example.com.",
    orByMail: "Or by email",
    otherAddress: "Another address",
    placeholder: "you@example.com",
    resend: "Send again",
    resentPrefix: "Sent again. ",
    sendLink: "Send the link",
    sentRest: "The email arrives within a minute. Not there? Check Spam. The link works for 15 minutes.",
  },
  ru: {
    checkMail: "Проверьте почту: мы отправили ссылку для входа на",
    failed: "Не получилось отправить. Попробуйте позже.",
    google: "Войти через Google",
    invalidEmail: "Введите адрес почты, например вы@example.com.",
    orByMail: "Или по почте",
    otherAddress: "Другой адрес",
    placeholder: "вы@example.com",
    resend: "Отправить ещё раз",
    resentPrefix: "Отправили ещё раз. ",
    sendLink: "Прислать ссылку",
    sentRest: "Письмо придёт в течение минуты. Нет письма? Загляните в «Спам». Ссылка действует 15 минут.",
  },
};

const ACCOUNT_WORDS: Record<Lang, AccountWords> = {
  en: {
    account: "Account",
    emailsDescription: "We have not emailed you and will not without your permission.",
    emailsFriend: "When someone adds me as a friend",
    emailsLegend: "What we may write about:",
    emailsNewDay: "When a new day comes out in my games",
    emailsTitle: "Emails from us",
    friends: "Friends",
    notNow: "Not now",
    nudgeDescription: "With an account you can add friends, compare results and play on different devices.",
    progress: "Your progress and streaks are saved on all your devices.",
    save: "Save",
    settings: "Settings",
    signIn: "Sign in",
    signInDescription: "Your history and streaks will be saved on all your devices.",
    signOut: "Sign out",
    signedInAs: (name) => `You are signed in as ${name}.`,
    stats: "Statistics",
  },
  ru: {
    account: "Аккаунт",
    emailsDescription: "Мы не присылали вам писем и не будем присылать без вашего разрешения.",
    emailsFriend: "Когда меня добавили в друзья",
    emailsLegend: "О чём можно написать:",
    emailsNewDay: "Когда вышел новый день в моих играх",
    emailsTitle: "Письма от нас",
    friends: "Друзья",
    notNow: "Не сейчас",
    nudgeDescription: "С аккаунтом можно добавлять друзей, сравнивать результаты и играть на разных устройствах.",
    progress: "Прогресс и серии сохраняются на всех ваших устройствах.",
    save: "Сохранить",
    settings: "Настройки",
    signIn: "Войти",
    signInDescription: "История и серии сохранятся на всех ваших устройствах.",
    signOut: "Выйти",
    signedInAs: (name) => `Вы вошли как ${name}.`,
    stats: "Статистика",
  },
};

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
  const { lang } = useLang();
  const words = SIGN_IN_WORDS[lang];
  return (
    <div className="kr-stack">
      <p className="pb-body" role="status">
        {words.checkMail} <strong>{to}</strong>.
      </p>
      <p className="pb-body pb-muted">
        {resent ? words.resentPrefix : ""}
        {words.sentRest}
      </p>
      <Button variant="secondary" fullWidth disabled={busy} onClick={onResend}>
        {words.resend}
      </Button>
      <Button variant="ghost" onClick={onOther}>
        {words.otherAddress}
      </Button>
    </div>
  );
}

function SignInForm(): ReactElement {
  const { lang } = useLang();
  const words = SIGN_IN_WORDS[lang];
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
      <button
        type="button"
        className="kr-google"
        onClick={() => {
          signInWithGoogle();
        }}
      >
        <GoogleLogo />
        {words.google}
      </button>
      <form className="kr-field" onSubmit={send} noValidate>
        <label className="pb-caption" htmlFor="signin-email">
          {words.orByMail}
        </label>
        <input
          id="signin-email"
          className="kr-input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={words.placeholder}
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
            {words.invalidEmail}
          </p>
        ) : null}
        {sending === "failed" ? (
          <p className="kr-error" role="alert">
            {words.failed}
          </p>
        ) : null}
        <Button type="submit" fullWidth disabled={sending === "sending"}>
          {words.sendLink}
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
 * signed-in one, with the stats, friends and settings pages.
 *
 * @param props - Dialog props.
 * @returns The dialog.
 */
export function AccountDialog(props: AccountDialogProps): ReactElement {
  const { account, onSignOut } = props;
  const { lang } = useLang();
  const words = ACCOUNT_WORDS[lang];
  if (account.user === null) {
    return (
      <Shell {...props} title={words.signIn} description={words.signInDescription}>
        <SignInForm />
      </Shell>
    );
  }
  return (
    <Shell {...props} title={words.account} description={words.signedInAs(displayName(account, lang))}>
      <div className="kr-stack">
        <p className="pb-body">{words.progress}</p>
        <div className="kr-links">
          <Link className="kr-link" to="/u/stats">
            {words.stats}
          </Link>
          <Link className="kr-link" to="/u/friends">
            {words.friends}
          </Link>
          <Link className="kr-link" to="/u/settings">
            {words.settings}
          </Link>
        </div>
        <Button variant="secondary" onClick={onSignOut}>
          {words.signOut}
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
  const { lang } = useLang();
  const words = ACCOUNT_WORDS[lang];
  const [friend, setFriend] = useState(false);
  const [newDay, setNewDay] = useState(false);
  return (
    <Shell
      {...props}
      onClose={onLater}
      title={words.emailsTitle}
      description={words.emailsDescription}
    >
      <div className="kr-stack">
        <fieldset className="kr-field kr-checks">
          <legend className="pb-body">{words.emailsLegend}</legend>
          <label className="kr-check">
            <input
              type="checkbox"
              checked={friend}
              onChange={(event) => {
                setFriend(event.target.checked);
              }}
            />
            <span className="pb-body">{words.emailsFriend}</span>
          </label>
          <label className="kr-check">
            <input
              type="checkbox"
              checked={newDay}
              onChange={(event) => {
                setNewDay(event.target.checked);
              }}
            />
            <span className="pb-body">{words.emailsNewDay}</span>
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
            {words.save}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onLater}>
            {words.notNow}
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
  const { lang } = useLang();
  const words = ACCOUNT_WORDS[lang];
  return (
    <Shell {...props} title={words.account} description={words.nudgeDescription}>
      <div className="kr-row">
        <Button variant="secondary" className="kr-solid" onClick={onSignIn}>
          {words.signIn}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {words.notNow}
        </Button>
      </div>
    </Shell>
  );
}
