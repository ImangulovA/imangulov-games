import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode, SubmitEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cx } from "@/design-system/reading-room/cx";
import { useLang } from "@/hooks/use-lang";
import {
  bankOf,
  canonicalLabel,
  closePrompt,
  commonestAnswers,
  formatRub,
  formatShare,
  goldenLabel,
  isRevealed,
  KIND_SCALE_DAY,
  ladderRunMs,
  listIndexOf,
  matchAnswer,
  MAX_LENGTH,
  nextPrompt,
  normalise,
  promptDay,
  PROMPT_SECONDS,
  promptWords,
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
import type { Lang } from "@/lib/lang";

import { Flap } from "./Flap";
import { askJudge, logAttempt } from "./net";
import type { Verdict } from "./net";

const NBSP = "\u00A0";
const TICK_MS = 250;
/** Shortest stay of the reveal before the next prompt (DESIGN § 2). */
const REVEAL_MS = 2500;
/** Time to read the reveal after the chair has stopped. */
const READ_MS = 1500;
const SECOND = 1000;

const RU_WORDS = {
  answer: "Ваш ответ",
  bank: "Банк дня",
  commonest: "Самые частые ответы",
  continue: "Дальше",
  fallback: "Судья не успел. Ответ засчитан условно: 100 ₽, проверим позже",
  finish: "К итогам",
  judging: "Судья проверяет ответ...",
  long: "Слишком длинный ответ",
  missed: "Можно было",
  newAnswer: "Этого ответа нет в нашем списке",
  newKind:
    "Этого ответа нет в нашем списке, судья его засчитал. Новые верные ответы приносят миллион",
  newFamous: "Этого ответа нет в нашем списке, но судья счёл его общеизвестным: полмиллиона",
  goldenWin: "Это золотой ответ задания: он всегда приносит миллион",
  millionRule: "Миллион дают ответы, которые называют реже 0,1% игроков, и золотой ответ",
  short: "Слишком короткий ответ",
  submit: "OK",
  timeLeft: "Осталось времени",
  timeout: "Время вышло",
  typed: "Вы ввели",
  judge: "Судья",
  wrong: "Не засчитано",
  counter: (index: number, total: number): string => `Задание ${String(index)} из ${String(total)}`,
  golden: (answer: string): string => `А миллион давал ответ ${answer}`,
  quoted: (answer: string): string => `«${answer}»`,
  rewrite: (answer: string): string =>
    `Судья поправил ответ на «${answer}». Нажмите OK или исправьте.`,
  share: (share: string): string => `Так ответили ${share} игроков`,
  step: (step: number): string => `Ступень ${String(step)} из ${String(TOP_STEP)}`,
};
type Words = typeof RU_WORDS;
const EN_WORDS: Words = {
  answer: "Your answer",
  bank: "Today's bank",
  commonest: "Most common answers",
  continue: "Next",
  fallback: "The judge ran out of time. Counted for now as £100; we will check it later",
  finish: "Results",
  judging: "The judge is checking the answer...",
  long: "Answer too long",
  missed: "Could have said",
  newAnswer: "This answer is not on our list",
  newKind:
    "This answer is not on our list; the judge accepted it. New valid answers win the million",
  newFamous: "This answer is not on our list, but the judge found it widely known: half a million",
  goldenWin: "This is the golden answer: it always wins the million",
  millionRule: "The million goes to answers under 0.1% of players give, and to the golden one",
  short: "Answer too short",
  submit: "OK",
  timeLeft: "Time left",
  timeout: "Time's up",
  judge: "Judge",
  typed: "You typed",
  wrong: "Not accepted",
  counter: (index: number, total: number): string => `Prompt ${String(index)} of ${String(total)}`,
  golden: (answer: string): string => `The £1,000,000 answer: ${answer}`,
  quoted: (answer: string): string => `“${answer}”`,
  rewrite: (answer: string): string =>
    `The judge changed your answer to “${answer}”. Press OK or edit it.`,
  share: (share: string): string => `${share} of players gave this answer`,
  step: (step: number): string => `Step ${String(step)} of ${String(TOP_STEP)}`,
};

/**
 * Words of the play screen in one language.
 *
 * @param lang - Language of the interface.
 * @returns The words.
 */
function wordsOf(lang: Lang): Words {
  return lang === "en" ? EN_WORDS : RU_WORDS;
}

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
 * @param state - The mode's state, with the reveal up.
 * @returns Milliseconds.
 */
function revealMs(state: Readonly<ModeState>): number {
  const done = state.answers[state.qi];
  if (done === undefined) {
    return REVEAL_MS;
  }
  const distance =
    routeOf(state.answers.slice(0, state.qi + 1)) - routeOf(state.answers.slice(0, state.qi));
  return Math.max(ladderRunMs(done.step) + REVEAL_MS, rideMs(done.step, distance) + READ_MS);
}

/**
 * How long the reveal waits for the ladder: the player first watches the highlight run up, then reads the result
 * (Amal, 2026-12-21).
 *
 * @param state - The mode's state, with the reveal up.
 * @returns Milliseconds.
 */
function holdMs(state: Readonly<ModeState>): number {
  return ladderRunMs(state.answers[state.qi]?.step ?? 0);
}

/**
 * What the reveal says about a closed prompt (DESIGN § 2).
 *
 * @param props - The prompt and how it was closed.
 * @param props.mode - The mode.
 * @param props.prompt - The prompt.
 * @param props.done - How it was closed.
 * @param props.bank - Bank of the day after it.
 * @param props.before - Bank of the day before it.
 * @param props.lang - Language of the interface.
 * @param props.children - The button to go on, at the end of the reveal.
 * @returns The reveal lines.
 */
function Reveal(props: {
  mode: Mode;
  prompt: Readonly<Prompt>;
  done: Readonly<DoneAnswer>;
  bank: number;
  before: number;
  lang: Lang;
  children: ReactNode;
}): ReactElement {
  const { mode, prompt, done, bank, before, lang, children } = props;
  const words = wordsOf(lang);
  const listed = listIndexOf(prompt, done.canonical) !== -1;
  const sign: "+" | "-" = mode === "rare" ? "+" : "-";
  const golden = goldenLabel(prompt, lang);
  const label = canonicalLabel(prompt, done.canonical, lang);
  // Why this sum (JUDGE_FIX_PLAN § 4.1, Amal 2026-12-28): the rare mode says where the million is.
  const kind = (promptDay(prompt.id) ?? 0) >= KIND_SCALE_DAY;
  let shareLine = "";
  let ruleLine = "";
  if (done.source === "fallback") {
    shareLine = words.fallback;
  } else if (mode === "rare" && done.golden) {
    shareLine = words.goldenWin;
  } else if (done.share !== null && listed) {
    shareLine = words.share(formatShare(done.share, lang));
    ruleLine = mode === "rare" && done.step < TOP_STEP ? words.millionRule : "";
  } else if (done.source !== "timeout") {
    shareLine = words.newAnswer;
    if (mode === "rare" && kind) {
      shareLine = done.step === TOP_STEP ? words.newKind : words.newFamous;
    }
  }
  // The row shows the list (or judge) form; what was typed stays visible when it differs (BUILD_SPEC § 3).
  const typed =
    done.source === "timeout" ||
    normalise(done.raw, prompt.strip) === normalise(label, prompt.strip)
      ? ""
      : done.raw.trim();
  // Three groups: what was said, the money, and the rest with the button. Phones stack them; wide screens lay them
  // out in two rows, so the card stays in the top third and the chair in sight (Amal, 2026-12-21).
  return (
    <div className="kr-krill-reveal">
      <div className="kr-krill-reveal__said">
        <p className="pb-caption kr-krill-reveal__step">{words.step(done.step)}</p>
        <p className="kr-krill-reveal__answer">
          {done.source === "timeout" ? words.timeout : words.quoted(label)}
        </p>
        {typed === "" ? null : (
          <p className="pb-body pb-muted">
            {words.typed}: {typed}
          </p>
        )}
        {shareLine === "" ? null : <p className="pb-body">{shareLine}</p>}
        {ruleLine === "" ? null : <p className="pb-body pb-muted">{ruleLine}</p>}
        {done.note === undefined ? null : (
          <p className="pb-body pb-muted">
            {words.judge}: {done.note}
          </p>
        )}
      </div>
      <div className="kr-krill-reveal__sum">
        <p
          className={cx(
            "kr-krill-reveal__money",
            mode === "rare" ? "kr-krill-plus" : "kr-krill-minus",
          )}
        >
          <Flap text={signedRub(sign, done.rub, lang)} />
        </p>
        <p className="pb-body kr-krill-bank">
          {words.bank}:{" "}
          <Flap text={formatRub(bank, NBSP, lang)} from={formatRub(before, NBSP, lang)} />
        </p>
      </div>
      <div className="kr-krill-reveal__more">
        <div className="kr-krill-reveal__lines">
          {mode === "rare" && done.source === "timeout" ? (
            <p className="pb-body">
              {words.missed}: {rarestAnswers(prompt, lang).join(", ")}
            </p>
          ) : null}
          <p className="pb-body">
            {words.commonest}: {commonestAnswers(prompt, lang).join(", ")}
          </p>
          {mode === "rare" && golden !== null && !done.golden ? (
            <p className="pb-body">{words.golden(golden)}</p>
          ) : null}
        </div>
        {children}
      </div>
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
 * One mode in play: the prompt with its clock and the answer field, then the reveal of each closed prompt with the commonest answers.
 *
 * @param props - The mode, its prompts and state.
 * @returns The prompt or the reveal.
 */
export function Play(props: PlayProps): ReactElement {
  const { mode, prompts, state, onChange, onAnnounce } = props;
  const { lang } = useLang();
  const words = wordsOf(lang);
  const prompt = prompts[state.qi];
  const revealed = isRevealed(state);
  // A reveal already up when the screen opens (a reload) shows at once; a fresh one waits for the ladder.
  const [shown, setShown] = useState(revealed);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<{ text: string; why: string; key: number } | null>(null);
  // Amal 2026-12-21: when the judge maps a typed answer onto a list answer, the field shows the judge's answer;
  // OK sends it, editing drops it. A spelling the judge already knows goes through at once.
  const [offer, setOffer] = useState<{ raw: string; done: DoneAnswer; label: string } | null>(null);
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
      lang,
      step: done?.step ?? 0,
      verdict,
    });
  };

  const close = (from: Readonly<ModeState>, done: Readonly<DoneAnswer>): void => {
    setText("");
    setError(null);
    setOffer(null);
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
    const timers: Array<number> = [];
    if (revealed) {
      if (shown) {
        next.current?.focus();
      } else {
        timers.push(
          window.setTimeout(() => {
            setShown(true);
          }, holdMs(latest.current)),
        );
      }
      if (!last) {
        timers.push(window.setTimeout(advance, revealMs(latest.current)));
      }
    } else {
      setShown(false);
      field.current?.focus();
    }
    return (): void => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
    // Runs when a reveal comes up or goes away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, state.qi]);

  useEffect(() => {
    if (shown && revealed) {
      next.current?.focus();
    }
    // Focus moves to «Дальше» once the result is up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  useEffect(() => {
    // The field was disabled while the judge ran: give it back with the judge's answer in it.
    if (offer !== null) {
      field.current?.focus();
    }
  }, [offer]);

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
    const verdict = await askJudge(prompt.id, norm, lang);
    setBusy(false);
    const resumed = resumeClock(latest.current, Date.now());
    if (!verdict.valid) {
      onChange(resumed);
      log(raw, "wrong", null);
      fail(words.wrong, verdict.reason ?? "");
      return;
    }
    const listIndex = listIndexOf(prompt, verdict.canonical);
    const done = scoreAccepted({ listIndex, mode, prompt, raw, verdict });
    if (
      listIndex !== -1 &&
      verdict.known !== true &&
      normalise(raw, prompt.strip) !== normalise(verdict.canonical, prompt.strip)
    ) {
      // The clock runs while the player decides.
      onChange(resumed);
      log(raw, "suggested", done);
      const label = canonicalLabel(prompt, done.canonical, lang);
      setText(label);
      setOffer({ done, label, raw });
      onAnnounce(words.rewrite(label));
      return;
    }
    log(raw, "accepted", done);
    close(resumed, done);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const raw = text.trim();
    if (raw === "" || busy || prompt === undefined || revealed) {
      return;
    }
    if (offer !== null && offer.label === raw) {
      // OK on the judge's answer sends it; the log keeps what the player typed.
      log(offer.raw, "accepted", offer.done);
      close(state, offer.done);
      return;
    }
    setOffer(null);
    const match = matchAnswer(prompt, raw, lang);
    if (match.kind === "length") {
      log(raw, "length", null);
      fail(match.tooShort ? words.short : words.long);
    } else if (match.kind === "reject") {
      log(raw, "reject", null);
      fail(words.wrong, match.why);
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
  const counter = words.counter(state.qi + 1, prompts.length);
  const said = promptWords(prompt, lang);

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
          aria-label={words.timeLeft}
        >
          {revealed ? "" : clockText(left)}
        </span>
      </div>
      <p className="kr-krill-prompt">{said.text}</p>
      {said.note === "" ? null : <p className="pb-body pb-muted kr-krill-note">{said.note}</p>}
      {done === undefined ? (
        <>
          <form className="kr-field" onSubmit={submit}>
            <label className="pb-caption" htmlFor="krillioner-answer">
              {words.answer}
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
                  setOffer(null);
                }}
              />
              <Button type="submit" variant="primary" disabled={busy}>
                {words.submit}
              </Button>
            </div>
          </form>
          <p id="krillioner-status" className="kr-krill-status" role="status">
            {busy ? <span className="kr-krill-judging">{words.judging}</span> : null}
            {!busy && error !== null ? <span className="kr-error">{error.text}</span> : null}
            {!busy && error !== null && error.why !== "" ? (
              <span className="pb-muted">{` (${error.why})`}</span>
            ) : null}
            {!busy && offer !== null ? <span>{words.rewrite(offer.label)}</span> : null}
          </p>
          <p className="pb-body kr-krill-bank kr-krill-bank--play">
            {words.bank}: {formatRub(bank, NBSP, lang)}
          </p>
        </>
      ) : shown ? (
        <Reveal
          mode={mode}
          prompt={prompt}
          done={done}
          bank={bank}
          before={bankOf(mode, state.answers.slice(0, state.qi))}
          lang={lang}
        >
          <div className="kr-row">
            <button ref={next} type="button" className="pb-btn pb-btn--primary" onClick={advance}>
              {last ? words.finish : words.continue}
            </button>
          </div>
        </Reveal>
      ) : null}
    </section>
  );
}
