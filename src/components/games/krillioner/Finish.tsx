import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { DayNav } from "@/components/games/DayNav";
import { ordinal } from "@/components/games/DayReport";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { useLang } from "@/hooks/use-lang";
import { useDayPlace } from "@/hooks/use-results";
import {
  answerLabel,
  bankOf,
  canonicalLabel,
  commonLoss,
  dateKeyOf,
  formatRub,
  KIND_SCALE_DAY,
  listIndexOf,
  MODE_NAMES,
  paidTiers,
  promptWords,
  rareMoney,
  shareText,
  shortShare,
  signedRub,
  tableResultOf,
  titleOf,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { KrillionerDay, KrillionerEdition, Mode, ModeState } from "@/lib/games/krillioner";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";
import { leadCup, placeLine, standingOf } from "@/lib/results/lead";
import { krillionerCard } from "@/lib/share-image/krillioner";
import type { KrillionerPlayed } from "@/lib/share-image/krillioner";

import { GAME_COLOR, STAGE_TOKENS } from "./colors";
import { useEdition } from "./edition";
import { Flap } from "./Flap";

const NBSP = "\u00A0";

const RU_WORDS = {
  answer: "Ответ",
  answers: "Ответы",
  copied: "Результат скопирован",
  copy: "Скопировать результат",
  golden: "золотой",
  manual: "Скопируйте результат",
  picture: "Картинка для шеринга",
  table: "Таблица дня",
  share: "Доля",
  sum: "Сумма",
  timeout: "Время вышло",
  withAnswers: "С ответами",
  withoutAnswers: "Без ответов",
  newShare: "новый",
  paid: "Сколько давали ответы из нашего списка",
  feedback: "Не согласны с судьёй или нашли ошибку? Напишите в Telegram:",
  or: "или",
  play: (mode: string): string => `Сыграть «${mode}»`,
  more: (count: number): string => `и ещё ${String(count)}`,
  otherKind: (million: string, half: string): string =>
    `Любой другой верный ответ: ${million}, или ${half}, если судья сочтёт его общеизвестным`,
  otherOld: (low: string, million: string): string =>
    `Любой другой верный ответ: от ${low} до ${million}`,
  otherCommon: (loss: string): string => `Ответ не из списка: ${loss}`,
};
type Words = typeof RU_WORDS;
const EN_WORDS: Words = {
  answer: "Answer",
  answers: "Answers",
  copied: "Result copied",
  copy: "Copy result",
  golden: "golden",
  manual: "Copy the result",
  picture: "Picture to share",
  table: "Daily leaderboard",
  share: "Share",
  sum: "Sum",
  timeout: "Time's up",
  withAnswers: "With answers",
  withoutAnswers: "Without answers",
  newShare: "new",
  paid: "What the answers on our list paid",
  feedback: "Disagree with the judge or found a mistake? Write to us on Telegram:",
  or: "or",
  play: (mode: string): string => `Play “${mode}”`,
  more: (count: number): string => `and ${String(count)} more`,
  otherKind: (million: string, half: string): string =>
    `Any other valid answer: ${million}, or ${half} if the judge finds it widely known`,
  otherOld: (low: string, million: string): string =>
    `Any other valid answer: from ${low} to ${million}`,
  otherCommon: (loss: string): string => `An answer off the list: ${loss}`,
};

/** Where players write about the judge (Amal 2026-12-28). */
const FEEDBACK_LINKS: ReadonlyArray<string> = ["abimangulov", "ai_mangulov"];

/**
 * Words of the finish screen in one language.
 *
 * @param lang - Language of the interface.
 * @returns The words.
 */
function wordsOf(lang: Lang): Words {
  return lang === "en" ? EN_WORDS : RU_WORDS;
}

/**
 * Colours of the stages of the road, read from the design tokens around an element. They go only into the share
 * picture, which is always light (`paletteOf`): on the dark theme the page is switched to light for the moment of
 * reading (synchronously, so nothing is painted in between) and switched back.
 *
 * @param element - Element inside the page.
 * @returns One CSS colour per prompt.
 */
function stageColors(element: Element): Array<string> {
  const root = document.documentElement;
  const theme = root.dataset.theme;
  root.dataset.theme = "light";
  try {
    const style = getComputedStyle(element);
    return STAGE_TOKENS.map((token) => style.getPropertyValue(token).trim());
  } finally {
    if (theme === undefined) {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = theme;
    }
  }
}

/**
 * Date of a day as the picture names it: «20 декабря», `20 December`.
 *
 * @param lang - Language of the picture.
 * @param dayIndex - Day index.
 * @param edition - The edition.
 * @returns Text.
 */
function dayDate(lang: Lang, dayIndex: number, edition: Readonly<KrillionerEdition>): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "ru", {
    day: "numeric",
    month: "long",
  }).format(new Date(`${dateKeyOf(dayIndex, edition)}T12:00:00`));
}

/**
 * The player's place in the mode's table of the day, with a link to the table. Sends the finished mode once
 * (`useDayPlace`); the line shows only the link until the table answers.
 *
 * @param props - The mode and what the player did.
 * @param props.mode - The mode.
 * @param props.state - What the player did.
 * @param props.lang - Language of the interface.
 * @param props.dayIndex - Day index.
 * @param props.archive - Whether the day is played from the archive.
 * @returns The line.
 */
function TablePlace(props: {
  mode: Mode;
  state: Readonly<ModeState>;
  lang: Lang;
  dayIndex: number;
  archive: boolean;
}): ReactElement {
  const { mode, state, lang, dayIndex, archive } = props;
  const edition = useEdition();
  const place = useDayPlace(
    edition.tables[mode],
    dayIndex,
    tableResultOf(mode, state.answers, archive),
  );
  const text = place === null ? null : placeLine(place, lang === "en", ordinal);
  return (
    <p className="kr-streak">
      {text}
      {text === null ? null : " · "}
      <Link
        className="kr-link"
        to={`${edition.path}/results`}
        search={{ day: archive ? dayIndex : undefined, mode }}
      >
        {wordsOf(lang).table}
      </Link>
    </p>
  );
}

/**
 * The table of one finished mode: its sum, title of the day and one row per prompt.
 *
 * @param props - The mode and its prompts.
 * @param props.mode - The mode.
 * @param props.day - The day.
 * @param props.state - What the player did.
 * @param props.lang - Language of the interface.
 * @param props.dayIndex - Day index.
 * @param props.archive - Whether the day is played from the archive.
 * @param props.ahead - Whether the site owner plays the day before its date: no table then.
 * @returns The block.
 */
function ModeTable(props: {
  mode: Mode;
  day: Readonly<KrillionerDay>;
  state: Readonly<ModeState>;
  lang: Lang;
  dayIndex: number;
  archive: boolean;
  ahead: boolean;
}): ReactElement {
  const { mode, day, state, lang, dayIndex, archive, ahead } = props;
  const words = wordsOf(lang);
  const name = MODE_NAMES[lang][mode];
  const bank = bankOf(mode, state.answers);
  const sign: "+" | "-" = mode === "rare" ? "+" : "-";
  return (
    <section className="kr-stack" aria-labelledby={`krillioner-${mode}`}>
      <div className="kr-answer">
        <h2 id={`krillioner-${mode}`} className="pb-label">
          {name}
        </h2>
        <p className="kr-krill-total">
          <Flap text={formatRub(bank, NBSP, lang)} />
        </p>
        <p className="pb-body kr-krill-title">{titleOf(mode, bank, lang)}</p>
        {ahead ? null : (
          <TablePlace mode={mode} state={state} lang={lang} dayIndex={dayIndex} archive={archive} />
        )}
      </div>
      <div className="kr-tablewrap" tabIndex={0} aria-label={`${words.answers}: ${name}`}>
        <table className="kr-table kr-table--fit kr-krill-table">
          <thead>
            <tr>
              <th scope="col">{words.answer}</th>
              <th scope="col">{words.share}</th>
              <th scope="col">{words.sum}</th>
            </tr>
          </thead>
          <tbody>
            {state.answers.map((answer, index) => {
              const timeout = answer.source === "timeout";
              const prompt = day[mode][index];
              let share = answer.share === null ? "?" : shortShare(answer.share, lang);
              if (
                prompt !== undefined &&
                answer.source !== "fallback" &&
                listIndexOf(prompt, answer.canonical) === -1
              ) {
                share = words.newShare;
              }
              if (timeout) {
                share = "";
              }
              let label = answer.canonical;
              if (timeout) {
                label = words.timeout;
              } else if (prompt !== undefined) {
                label = canonicalLabel(prompt, answer.canonical, lang);
              }
              return (
                <tr key={prompt?.id ?? index}>
                  <td className="kr-table__name">
                    <div className="kr-krill-ask">
                      <span className="kr-krill-cell">
                        <strong>{label}</strong>
                        {answer.golden ? (
                          <span className="kr-badge kr-badge--win">{words.golden}</span>
                        ) : null}
                      </span>
                      <span className="pb-muted">
                        {prompt === undefined ? "" : promptWords(prompt, lang).text}
                      </span>
                    </div>
                  </td>
                  <td className="kr-table__num">{share}</td>
                  <td className="kr-table__num">{signedRub(sign, answer.rub, lang)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Paid mode={mode} day={day} count={state.answers.length} lang={lang} dayIndex={dayIndex} />
    </section>
  );
}

/**
 * What the list answers of each played prompt paid, PAID_TOP per sum (JUDGE_FIX_PLAN § 4.2, Amal 2026-12-28). Shown
 * only for a finished mode, so it spoils nothing; the other mode has other prompts.
 *
 * @param props - The mode and the day.
 * @param props.mode - The mode.
 * @param props.day - The day.
 * @param props.count - Prompts played.
 * @param props.lang - Language of the interface.
 * @param props.dayIndex - Day index: picks the rule for answers off the list.
 * @returns The folded block.
 */
function Paid(props: {
  mode: Mode;
  day: Readonly<KrillionerDay>;
  count: number;
  lang: Lang;
  dayIndex: number;
}): ReactElement {
  const { mode, day, count, lang, dayIndex } = props;
  const words = wordsOf(lang);
  const sign: "+" | "-" = mode === "rare" ? "+" : "-";
  const rub = (sum: number): string => formatRub(sum, NBSP, lang);
  let other = words.otherCommon(signedRub("-", commonLoss(1), lang));
  if (mode === "rare") {
    other =
      dayIndex >= KIND_SCALE_DAY
        ? words.otherKind(rub(rareMoney(TOP_STEP)), rub(rareMoney(TOP_STEP - 1)))
        : words.otherOld(rub(rareMoney(TOP_STEP - 2)), rub(rareMoney(TOP_STEP)));
  }
  return (
    <details className="kr-krill-paid">
      <summary className="pb-body">{words.paid}</summary>
      {day[mode].slice(0, count).map((prompt) => (
        <div key={prompt.id} className="kr-krill-paid__prompt">
          <p className="pb-body">
            <strong>{promptWords(prompt, lang).text}</strong>
          </p>
          <ul className="kr-krill-paid__list">
            {paidTiers(prompt, mode).map((tier) => (
              <li key={tier.step} className="pb-body">
                <span className="kr-krill-paid__sum">{signedRub(sign, tier.rub, lang)}</span>{" "}
                {tier.answers
                  .map((answer) =>
                    mode === "rare" && prompt.golden !== null && answer.c === prompt.golden.c
                      ? `${answerLabel(answer, lang)} (${words.golden})`
                      : answerLabel(answer, lang),
                  )
                  .join(", ")}
                {tier.more > 0 ? <span className="pb-muted">, {words.more(tier.more)}</span> : null}
              </li>
            ))}
            <li className="pb-body pb-muted">{other}</li>
          </ul>
        </div>
      ))}
    </details>
  );
}

/**
 * Where to write about the judge.
 *
 * @param props - Language.
 * @param props.lang - Language of the interface.
 * @returns The line.
 */
function Feedback(props: { lang: Lang }): ReactElement {
  const words = wordsOf(props.lang);
  return (
    <p className="pb-body">
      {words.feedback}{" "}
      {FEEDBACK_LINKS.map((name, index) => (
        <span key={name}>
          {index > 0 ? ` ${words.or} ` : ""}
          <a href={`https://t.me/${name}`} target="_blank" rel="noopener noreferrer">
            @{name}
          </a>
        </span>
      ))}
    </p>
  );
}

export interface FinishProps {
  day: Readonly<KrillionerDay>;
  /** Day index. */
  dayIndex: number;
  /** Whether the day is played from the archive, after its own date. */
  archive: boolean;
  /** Whether the site owner plays the day before its date: nothing goes to the day's table. */
  ahead: boolean;
  /** States of both modes; null for a mode not started. */
  states: Readonly<Record<Mode, ModeState | null>>;
  /** Finished modes, rare first. */
  played: ReadonlyArray<Mode>;
  /** Opens a mode not yet played. */
  onPlay: (mode: Mode) => void;
  /** Reports changes to screen readers. */
  onAnnounce: (text: string) => void;
}

/**
 * The end of the day: a table per finished mode, the other mode's button when it is left, and the share text and
 * picture of everything played.
 *
 * @param props - The day and the states.
 * @returns The finish screen.
 */
export function Finish(props: FinishProps): ReactElement {
  const { day, dayIndex, archive, ahead, states, played, onPlay, onAnnounce } = props;
  const { lang } = useLang();
  const edition = useEdition();
  const words = wordsOf(lang);
  const holder = useRef<HTMLDivElement>(null);
  const [colors, setColors] = useState<ReadonlyArray<string>>([]);
  const [withAnswers, setWithAnswers] = useState(false);
  useEffect(() => {
    if (holder.current !== null) {
      setColors(stageColors(holder.current));
    }
  }, []);
  const results: Array<KrillionerPlayed> = played.flatMap((mode) => {
    const state = states[mode];
    return state === null ? [] : [{ answers: state.answers, mode }];
  });
  const left = edition.modes.filter((mode) => !played.includes(mode));
  // Same queries as each mode's TablePlace, so both read one request per mode.
  const resultOf = (mode: Mode): ReturnType<typeof tableResultOf> | null => {
    const state = played.includes(mode) && !ahead ? states[mode] : null;
    return state === null ? null : tableResultOf(mode, state.answers, archive);
  };
  const standings = {
    common: standingOf(useDayPlace(edition.tables.common, dayIndex, resultOf("common"))),
    rare: standingOf(useDayPlace(edition.tables.rare, dayIndex, resultOf("rare"))),
  };
  const main = standings[results[0]?.mode ?? "rare"];
  const link = `${LIVE_SITE}${edition.path}`;
  return (
    <div className="kr-stack" ref={holder}>
      {results.map((result) => {
        const state = states[result.mode];
        return state === null ? null : (
          <ModeTable
            key={result.mode}
            mode={result.mode}
            day={day}
            state={state}
            lang={lang}
            dayIndex={dayIndex}
            archive={archive}
            ahead={ahead}
          />
        );
      })}
      <Feedback lang={lang} />
      {left.map((mode) => (
        <div key={mode} className="kr-row">
          <Button
            variant="secondary"
            className="kr-solid"
            onClick={() => {
              onPlay(mode);
            }}
          >
            {words.play(MODE_NAMES[lang][mode])}
          </Button>
        </div>
      ))}
      <ShareButton
        text={() =>
          shareText(
            link,
            results.map((result) => ({
              bank: bankOf(result.mode, result.answers),
              cup: leadCup(standings[result.mode].leading, standings[result.mode].topTenth),
              mode: result.mode,
              steps: result.answers.map((answer) => answer.step),
            })),
            lang,
            dayIndex,
          )
        }
        label={words.copy}
        copied={words.copied}
        manual={words.manual}
        onAnnounce={onAnnounce}
      />
      <div className="kr-row" role="group" aria-label={words.picture}>
        <Button
          variant="secondary"
          aria-pressed={!withAnswers}
          className={withAnswers ? undefined : "kr-solid"}
          onClick={() => {
            setWithAnswers(false);
          }}
        >
          {words.withoutAnswers}
        </Button>
        <Button
          variant="secondary"
          aria-pressed={withAnswers}
          className={withAnswers ? "kr-solid" : undefined}
          onClick={() => {
            setWithAnswers(true);
          }}
        >
          {words.withAnswers}
        </Button>
      </div>
      <ShareImage
        card={({ leading }) =>
          krillionerCard({
            answers: withAnswers,
            colors,
            date: dayDate(lang, dayIndex, edition),
            day,
            dayIndex,
            edition,
            lang,
            leading,
            played: results,
          })
        }
        facts={{ elapsedMs: 0, ...main }}
        gameColor={GAME_COLOR}
        lang={lang}
        onAnnounce={onAnnounce}
      />
      {/* As in the other games: the day before and after (days ahead for the site owner only), the archive, the hub. */}
      <DayNav game={localGame(hubGame(edition.id), lang)} day={dayIndex} lang={lang} />
    </div>
  );
}
