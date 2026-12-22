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
  bankOf,
  canonicalLabel,
  dateKeyOf,
  formatRub,
  KRILLIONER_ID,
  KRILLIONER_PATH,
  KRILLIONER_TABLES,
  MODE_NAMES,
  promptWords,
  shareText,
  shortShare,
  signedRub,
  tableResultOf,
  titleOf,
} from "@/lib/games/krillioner";
import type { KrillionerDay, Mode, ModeState } from "@/lib/games/krillioner";
import { hubGame, LIVE_SITE, localGame } from "@/lib/hub/games";
import type { Lang } from "@/lib/lang";
import { leadCup, placeLine, standingOf } from "@/lib/results/lead";
import { krillionerCard } from "@/lib/share-image/krillioner";
import type { KrillionerPlayed } from "@/lib/share-image/krillioner";

import { GAME_COLOR, STAGE_TOKENS } from "./colors";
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
  play: (mode: string): string => `Сыграть «${mode}»`,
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
  play: (mode: string): string => `Play “${mode}”`,
};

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
 * Colours of the stages of the road, read from the design tokens around an element.
 *
 * @param element - Element inside the page.
 * @returns One CSS colour per prompt.
 */
function stageColors(element: Element): Array<string> {
  const style = getComputedStyle(element);
  return STAGE_TOKENS.map((token) => style.getPropertyValue(token).trim());
}

/**
 * Date of a day as the picture names it: «20 декабря», `20 December`.
 *
 * @param lang - Language of the picture.
 * @param dayIndex - Day index.
 * @returns Text.
 */
function dayDate(lang: Lang, dayIndex: number): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "ru", {
    day: "numeric",
    month: "long",
  }).format(new Date(`${dateKeyOf(dayIndex)}T12:00:00`));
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
  const place = useDayPlace(
    KRILLIONER_TABLES[mode],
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
        to="/krillioner/results"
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
    </section>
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
  const left = (["rare", "common"] as const).filter((mode) => !played.includes(mode));
  // Same queries as each mode's TablePlace, so both read one request per mode.
  const resultOf = (mode: Mode): ReturnType<typeof tableResultOf> | null => {
    const state = played.includes(mode) && !ahead ? states[mode] : null;
    return state === null ? null : tableResultOf(mode, state.answers, archive);
  };
  const standings = {
    common: standingOf(useDayPlace(KRILLIONER_TABLES.common, dayIndex, resultOf("common"))),
    rare: standingOf(useDayPlace(KRILLIONER_TABLES.rare, dayIndex, resultOf("rare"))),
  };
  const main = standings[results[0]?.mode ?? "rare"];
  const link = `${LIVE_SITE}${KRILLIONER_PATH}`;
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
            date: dayDate(lang, dayIndex),
            day,
            dayIndex,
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
      <DayNav game={localGame(hubGame(KRILLIONER_ID), lang)} day={dayIndex} lang={lang} />
    </div>
  );
}
