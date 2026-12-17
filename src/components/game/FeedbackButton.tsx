import { useEffect, useRef, useState } from "react";
import type { ReactElement, RefObject } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/design-system/reading-room/Button";
import { IconBug } from "@/design-system/reading-room/Icons";
import {
  TEXT_MAX,
  TEXT_MIN,
  TURNSTILE_ACTION,
  loadTurnstile,
  sendFeedback,
  sitekeyFor,
} from "@/lib/feedback";
import type { FeedbackKind, FeedbackResult } from "@/lib/feedback";

import { useLang } from "@/hooks/use-lang";

import { EN_FEEDBACK, RU_FEEDBACK } from "./feedback-words";
import type { FeedbackWords } from "./feedback-words";

/** Props of {@link FeedbackButton}. */
export interface FeedbackButtonProps {
  /** Words; the site's language by default. */
  words?: FeedbackWords;
}

/**
 * Bug icon for the header: opens a form (something broken / an idea, text, optional email) that becomes a GitHub
 * issue through `POST /api/feedback`.
 *
 * @param props - Words.
 * @returns The button and its dialog.
 */
export function FeedbackButton(props: FeedbackButtonProps): ReactElement {
  const { lang } = useLang();
  const words = props.words ?? (lang === "en" ? EN_FEEDBACK : RU_FEEDBACK);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="icon"
        aria-label={words.button}
        title={words.button}
        onClick={() => {
          setOpen(true);
        }}
      >
        <IconBug />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="pb-root kr-dialog" lang={words.lang}>
          <DialogHeader>
            <DialogTitle className="kr-dialog__title">{words.title}</DialogTitle>
            <DialogDescription className="pb-body pb-muted">{words.note}</DialogDescription>
          </DialogHeader>
          {open ? (
            <FeedbackForm
              words={words}
              onClose={() => {
                setOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

interface FeedbackFormProps {
  words: FeedbackWords;
  onClose: () => void;
}

/** Turnstile widget state of the form. */
interface Captcha {
  /** Element the widget renders into. */
  box: RefObject<HTMLDivElement | null>;
  /** Token, empty until the check passes. */
  token: string;
  /** Asks for a new token after a failed send. */
  reset: () => void;
}

function useTurnstile(lang: string): Captcha {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  useEffect(() => {
    let alive = true;
    const clear = (): void => {
      setToken("");
    };
    const mount = async (): Promise<void> => {
      try {
        const api = await loadTurnstile();
        if (!alive || box.current === null) {
          return;
        }
        widget.current =
          api.render(box.current, {
            action: TURNSTILE_ACTION,
            callback: setToken,
            "error-callback": clear,
            "expired-callback": clear,
            language: lang,
            sitekey: sitekeyFor(window.location.hostname),
          }) ?? null;
      } catch {
        clear();
      }
    };
    void mount();
    return () => {
      alive = false;
      const id = widget.current;
      if (id !== null) {
        window.turnstile?.remove(id);
      }
    };
  }, [lang]);
  const reset = (): void => {
    setToken("");
    const id = widget.current;
    if (id !== null) {
      window.turnstile?.reset(id);
    }
  };
  return { box, reset, token };
}

function FeedbackForm({ words, onClose }: FeedbackFormProps): ReactElement {
  const [kind, setKind] = useState<FeedbackKind>("bug");
  const [text, setText] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const captcha = useTurnstile(words.lang);

  if (result?.ok === true) {
    return (
      <div className="kr-stack">
        <p className="pb-body" role="status">
          {words.thanks(result.number)}
        </p>
        <div className="kr-row">
          <Button onClick={onClose}>{words.close}</Button>
        </div>
      </div>
    );
  }

  const ready = text.trim().length >= TEXT_MIN && captcha.token !== "" && !sending;
  const submit = async (): Promise<void> => {
    setSending(true);
    const sent = await sendFeedback({
      email: email.trim(),
      kind,
      lang: words.lang,
      page: window.location.pathname + window.location.search,
      text: text.trim(),
      turnstile: captcha.token,
      website,
    });
    setSending(false);
    setResult(sent);
    if (!sent.ok) {
      captcha.reset();
    }
  };

  return (
    <form
      className="kr-stack kr-feedback"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          void submit();
        }
      }}
    >
      <div className="kr-feedback__kinds" role="group" aria-label={words.title}>
        <Button
          variant="secondary"
          className="kr-feedback__kind"
          aria-pressed={kind === "bug"}
          onClick={() => {
            setKind("bug");
          }}
        >
          {words.bug}
        </Button>
        <Button
          variant="secondary"
          className="kr-feedback__kind"
          aria-pressed={kind === "idea"}
          onClick={() => {
            setKind("idea");
          }}
        >
          {words.idea}
        </Button>
      </div>
      <div className="kr-field">
        <label className="pb-caption" htmlFor="feedback-text">
          {words.text}
        </label>
        <textarea
          id="feedback-text"
          className="kr-input kr-input--area"
          rows={5}
          maxLength={TEXT_MAX}
          required
          placeholder={kind === "bug" ? words.bugHint : words.ideaHint}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>
      <div className="kr-field">
        <label className="pb-caption" htmlFor="feedback-email">
          {words.email}
        </label>
        <input
          id="feedback-email"
          className="kr-input"
          type="email"
          autoComplete="email"
          placeholder={words.emailHint}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
          }}
        />
        {email.trim() === "" ? null : (
          <p className="kr-feedback__warn" role="note">
            {words.emailWarning}
          </p>
        )}
      </div>
      <label className="kr-feedback__trap" aria-hidden="true">
        Website
        <input
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => {
            setWebsite(event.target.value);
          }}
        />
      </label>
      <div ref={captcha.box} className="kr-feedback__captcha" />
      {captcha.token === "" ? <p className="pb-caption pb-muted">{words.captchaWait}</p> : null}
      {result?.ok === false ? (
        <p className="kr-feedback__warn" role="alert">
          {words.failed[result.reason]}
        </p>
      ) : null}
      <Button type="submit" fullWidth disabled={!ready}>
        {sending ? words.sending : words.send}
      </Button>
    </form>
  );
}
