import { useEffect, useRef, useState } from "react";
import type { ReactElement, SubmitEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cx } from "@/design-system/reading-room/cx";
import {
  bankOf,
  closePrompt,
  commonestAnswers,
  formatRub,
  formatShare,
  isRevealed,
  listIndexOf,
  matchAnswer,
  MAX_LENGTH,
  nextPrompt,
  normalise,
  PROMPT_SECONDS,
  rarestAnswers,
  resumeClock,
  rideMs,
  routeOf,
  scoreAccepted,
  signedRub,
  timedOut,
  timeLeft,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { DoneAnswer, Mode, ModeState, Prompt } from "@/lib/games/krillioner";

import { askJudge, logAttempt } from "./net";
import type { Verdict } from "./net";

const NBSP = "\u00A0";
const TICK_MS = 250;
/** Shortest stay of the reveal before the next prompt (DESIGN § 2). */
const REVEAL_MS = 2500;
/** Time to read the reveal after the chair has stopped. */
const READ_MS = 1500;
const SECOND = 1000;

const WORDS = {
  answer: "Ваш ответ",
  bank: "Банк дня",
  continue: "Дальше",
  fallback: "Судья не успел. Ответ засчитан условно: 100 ₽, проверим позже",
  finish: "К итогам",
  hint: "Подсказка: самые частые ответы",
  hintNote: "Подсказка одна на день",
  hintShown: "Самые частые ответы",
  judging: "Судья проверяет ответ...",
  leader: "Самый частый ответ",
  long: "Слишком длинный ответ",
  missed: "Можно было",
  newAnswer: "Этого ответа нет в нашем списке",
  short: "Слишком короткий ответ",
  submit: "OK",
  timeout: "Время вышло",
  wrong: "Не засчитано",
} as const;

/**
 * Current time, refreshed a few times a second while the prompt runs.
 *
 * @param running - Whether to keep refreshing.
 * @returns Time, ms.
 */
function useNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: number | null = null;
    if (running) {
      setNow(Date.now());
      timer = window.setInterval(() => {
        setNow(Date.now());
      }, TICK_MS);
    }
    return (): void => {
      if (timer !== null) {
        window.clearInterval(timer);
      }
    };
  }, [running]);
  return now;
}

/**
 * Seconds left as the clock shows them: «0:24».
 *
 * @param ms - Milliseconds left.
 * @returns Text.
 */
function clockText(ms: number): string {
  const seconds = Math.ceil(ms / SECOND);
  return `0:${String(seconds).padStart(2, "0")}`;
}

/**
 * How long the reveal of the shown prompt stays: until the chair has ridden and the reveal is read.
 *
 * @param mode - The mode.
 * @param state - The mode's state, with the reveal up.
 * @returns Milliseconds.
 */
function revealMs(mode: Mode, state: Readonly<ModeState>): number {
  const done = state.answers[state.qi];
  if (done === undefined) {
    return REVEAL_MS;
  }
  const distance =
    routeOf(mode, state.answers.slice(0, state.qi + 1)) -
    routeOf(mode, state.answers.slice(0, state.qi));
  return Math.max(REVEAL_MS, rideMs(done.step, distance) + READ_MS);
}

/**
 * What the reveal says about a closed prompt (DESIGN § 2).
 *
 * @param props - The prompt and how it was closed.
 * @param props.mode - The mode.
 * @param props.prompt - The prompt.
 * @param props.done - How it was closed.
 * @param props.bank - Bank of the day after it.
 * @returns The reveal lines.
 */
function Reveal(props: {
  mode: Mode;
  prompt: Readonly<Prompt>;
  done: Readonly<DoneAnswer>;
  bank: number;
}): ReactElement {
  const { mode, prompt, done, bank } = props;
  const listed = listIndexOf(prompt, done.canonical) !== -1;
  const [leader] = commonestAnswers(prompt);
  const sign: "+" | "-" = mode === "rare" ? "+" : "-";
  const golden = prompt.golden;
  let shareLine = "";
  if (done.source === "fallback") {
    shareLine = WORDS.fallback;
  } else if (done.share !== null && listed) {
    shareLine = `Так ответили ${formatShare(done.share)} игроков`;
  } else if (done.source !== "timeout") {
    shareLine = WORDS.newAnswer;
  }
  // The row shows the list (or judge) form; what was typed stays visible when it differs (BUILD_SPEC § 3).
  const typed =
    done.source === "timeout" ||
    normalise(done.raw, prompt.strip) === normalise(done.canonical, prompt.strip)
      ? ""
      : done.raw.trim();
  return (
    <div className="kr-krill-reveal">
      <p className="pb-caption">
        Ступень {String(done.step)} из {String(TOP_STEP)}
      </p>
      <p className="kr-krill-reveal__answer">
        {done.source === "timeout" ? WORDS.timeout : `«${done.canonical}»`}
      </p>
      {typed === "" ? null : <p className="pb-body pb-muted">Вы ввели: {typed}</p>}
      {shareLine === "" ? null : <p className="pb-body">{shareLine}</p>}
      <p
        className={cx(
          "kr-krill-reveal__money",
          mode === "rare" ? "kr-krill-plus" : "kr-krill-minus",
        )}
      >
        {signedRub(sign, done.rub)}
      </p>
      {mode === "rare" && done.source === "timeout" ? (
        <p className="pb-body">
          {WORDS.missed}: {rarestAnswers(prompt).join(", ")}
        </p>
      ) : null}
      {mode === "common" && done.rub > 0 && leader !== undefined ? (
        <p className="pb-body">
          {WORDS.leader}: {leader}
        </p>
      ) : null}
      {mode === "rare" && golden !== null && !done.golden ? (
        <p className="pb-body">А миллион давал ответ {golden.c}</p>
      ) : null}
      <p className="pb-body kr-krill-bank">
        {WORDS.bank}: {formatRub(bank, NBSP)}
      </p>
    </div>
  );
}

export interface PlayProps {
  mode: Mode;
  prompts: ReadonlyArray<Prompt>;
  state: Readonly<ModeState>;
  /** Saves a new state of the mode. */
  onChange: (next: ModeState) => void;
  /** Reports changes to screen readers. */
  onAnnounce: (text: string) => void;
}

/**
 * One mode in play: the prompt with its clock, the answer field and the hint, then the reveal of each closed prompt.
 *
 * @param props - The mode, its prompts and state.
 * @returns The prompt or the reveal.
 */
export function Play(props: PlayProps): ReactElement {
  const { mode, prompts, state, onChange, onAnnounce } = props;
  const prompt = prompts[state.qi];
  const revealed = isRevealed(state);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<{ text: string; why: string; key: number } | null>(null);
  const now = useNow(!revealed && !busy);
  const left = timeLeft(state, now);
  const field = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const latest = useRef(state);
  latest.current = state;
  const last = state.qi >= prompts.length - 1;

  const startedAt = (): number => (state.deadlineAt ?? Date.now()) - PROMPT_SECONDS * SECOND;

  const log = (raw: string, verdict: Verdict, done: Readonly<DoneAnswer> | null): void => {
    if (prompt === undefined) {
      return;
    }
    logAttempt({
      canonical: done?.canonical ?? "",
      mode,
      ms: Math.max(0, Date.now() - startedAt()),
      norm: normalise(raw, prompt.strip),
      promptId: prompt.id,
      raw,
      source: done?.source ?? "",
      step: done?.step ?? 0,
      verdict,
    });
  };

  const close = (from: Readonly<ModeState>, done: Readonly<DoneAnswer>): void => {
    setText("");
    setError(null);
    onChange(closePrompt(from, done));
  };

  useEffect(() => {
    if (revealed || busy || state.deadlineAt === null || left > 0) {
      return;
    }
    log("", "timeout", null);
    close(state, timedOut(mode));
    // The clock closes the prompt once, when it runs out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, revealed, busy]);

  const advance = (): void => {
    onChange(nextPrompt(latest.current, Date.now()));
  };

  useEffect(() => {
    let timer: number | null = null;
    if (revealed) {
      next.current?.focus();
      if (!last) {
        timer = window.setTimeout(advance, revealMs(mode, latest.current));
      }
    } else {
      field.current?.focus();
    }
    return (): void => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
    // Runs when a reveal comes up or goes away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, state.qi]);

  const fail = (message: string, why = ""): void => {
    setError({ key: Date.now(), text: message, why });
    onAnnounce(why === "" ? message : `${message}: ${why}`);
  };

  const judge = async (raw: string, norm: string): Promise<void> => {
    if (prompt === undefined) {
      return;
    }
    const paused = { ...state, pausedAt: Date.now() };
    onChange(paused);
    setBusy(true);
    const verdict = await askJudge(prompt.id, norm);
    setBusy(false);
    const resumed = resumeClock(latest.current, Date.now());
    if (!verdict.valid) {
      onChange(resumed);
      log(raw, "wrong", null);
      fail(WORDS.wrong);
      return;
    }
    const done = scoreAccepted({
      listIndex: listIndexOf(prompt, verdict.canonical),
      mode,
      prompt,
      raw,
      verdict,
    });
    log(raw, "accepted", done);
    close(resumed, done);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const raw = text.trim();
    if (raw === "" || busy || prompt === undefined || revealed) {
      return;
    }
    const match = matchAnswer(prompt, raw);
    if (match.kind === "length") {
      log(raw, "length", null);
      fail(match.tooShort ? WORDS.short : WORDS.long);
    } else if (match.kind === "reject") {
      log(raw, "reject", null);
      fail(WORDS.wrong, match.why);
    } else if (match.kind === "list") {
      const done = scoreAccepted({
        fuzzy: match.how === "fuzzy",
        listIndex: match.index,
        mode,
        prompt,
        raw,
      });
      log(raw, "accepted", done);
      close(state, done);
    } else {
      setError(null);
      void judge(raw, match.norm);
    }
  };

  if (prompt === undefined) {
    return <div />;
  }
  const done = revealed ? state.answers[state.qi] : undefined;
  const bank = bankOf(mode, state.answers);
  const hintHere = state.hintAt === state.qi;
  const counter = `Задание ${String(state.qi + 1)} из ${String(prompts.length)}`;

  return (
    <section
      className={cx("kr-krill-play", revealed && "kr-krill-play--revealed")}
      aria-label={counter}
    >
      <div className="kr-krill-bar">
        <span className="pb-label">{counter}</span>
        <span
          className={cx(
            "kr-krill-clock",
            left <= 10 * SECOND && !revealed && "kr-krill-clock--low",
          )}
          role="timer"
          aria-label="Осталось времени"
        >
          {revealed ? "" : clockText(left)}
        </span>
      </div>
      <p className="kr-krill-prompt">{prompt.text}</p>
      {prompt.note === "" ? null : <p className="pb-body pb-muted kr-krill-note">{prompt.note}</p>}
      {done === undefined ? (
        <>
          <form className="kr-field" onSubmit={submit}>
            <label className="pb-caption" htmlFor="krillioner-answer">
              {WORDS.answer}
            </label>
            <div className="kr-krill-entry">
              <input
                ref={field}
                id="krillioner-answer"
                key={error?.key ?? 0}
                className={cx("kr-input", error !== null && "kr-krill-shake")}
                value={text}
                maxLength={MAX_LENGTH + 20}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                disabled={busy}
                aria-invalid={error === null ? undefined : "true"}
                aria-describedby="krillioner-status"
                onChange={(event) => {
                  setText(event.target.value);
                }}
              />
              <Button type="submit" variant="primary" disabled={busy}>
                {WORDS.submit}
              </Button>
            </div>
          </form>
          <p id="krillioner-status" className="kr-krill-status" role="status">
            {busy ? <span className="kr-krill-judging">{WORDS.judging}</span> : null}
            {!busy && error !== null ? <span className="kr-error">{error.text}</span> : null}
            {!busy && error !== null && error.why !== "" ? (
              <span className="pb-muted">{` (${error.why})`}</span>
            ) : null}
          </p>
          {mode === "rare" && state.hintAt === null ? (
            <div className="kr-row">
              <Button
                variant="ghost"
                onClick={() => {
                  onChange({ ...state, hintAt: state.qi });
                }}
              >
                {WORDS.hint}
              </Button>
              <span className="pb-body pb-muted">{WORDS.hintNote}</span>
            </div>
          ) : null}
          {mode === "rare" && hintHere ? (
            <p className="pb-body kr-krill-hint">
              {WORDS.hintShown}: {commonestAnswers(prompt).join(", ")}
            </p>
          ) : null}
          <p className="pb-body kr-krill-bank">
            {WORDS.bank}: {formatRub(bank, NBSP)}
          </p>
        </>
      ) : (
        <>
          <Reveal mode={mode} prompt={prompt} done={done} bank={bank} />
          <div className="kr-row">
            <button ref={next} type="button" className="pb-btn pb-btn--primary" onClick={advance}>
              {last ? WORDS.finish : WORDS.continue}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
