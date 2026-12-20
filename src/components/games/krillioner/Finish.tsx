import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import {
  bankOf,
  formatRub,
  formatShare,
  KRILLIONER_PATH,
  MODE_NAMES,
  shareText,
  signedRub,
  titleOf,
} from "@/lib/games/krillioner";
import type { KrillionerDay, Mode, ModeState } from "@/lib/games/krillioner";
import { LIVE_SITE } from "@/lib/hub/games";
import { krillionerCard } from "@/lib/share-image/krillioner";
import type { KrillionerPlayed } from "@/lib/share-image/krillioner";

import { GAME_COLOR, STAGE_TOKENS } from "./colors";

const NBSP = "\u00A0";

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
 * Today's date as the picture names it: «21 декабря».
 *
 * @returns Text.
 */
function today(): string {
  return new Intl.DateTimeFormat("ru", { day: "numeric", month: "long" }).format(new Date());
}

/**
 * The table of one finished mode: its sum, title of the day and one row per prompt.
 *
 * @param props - The mode and its prompts.
 * @param props.mode - The mode.
 * @param props.day - The day.
 * @param props.state - What the player did.
 * @returns The block.
 */
function ModeTable(props: {
  mode: Mode;
  day: Readonly<KrillionerDay>;
  state: Readonly<ModeState>;
}): ReactElement {
  const { mode, day, state } = props;
  const bank = bankOf(mode, state.answers);
  const sign: "+" | "-" = mode === "rare" ? "+" : "-";
  return (
    <section className="kr-stack" aria-labelledby={`krillioner-${mode}`}>
      <div className="kr-answer">
        <h2 id={`krillioner-${mode}`} className="pb-label">
          {MODE_NAMES[mode]}
        </h2>
        <p className="kr-krill-total">{formatRub(bank, NBSP)}</p>
        <p className="pb-body kr-krill-title">{titleOf(mode, bank)}</p>
      </div>
      <div className="kr-tablewrap" tabIndex={0} aria-label={`Ответы: ${MODE_NAMES[mode]}`}>
        <table className="kr-table kr-table--fit kr-krill-table">
          <thead>
            <tr>
              <th scope="col">Ответ</th>
              <th scope="col">Доля</th>
              <th scope="col">Сумма</th>
            </tr>
          </thead>
          <tbody>
            {state.answers.map((answer, index) => {
              const timeout = answer.source === "timeout";
              let share =
                answer.share === null
                  ? "?"
                  : formatShare(answer.share).replace("~", "").replace("меньше ", "<");
              if (timeout) {
                share = "";
              }
              return (
                <tr key={day[mode][index]?.id ?? index}>
                  <td className="kr-table__name">
                    <div className="kr-krill-ask">
                      <span className="kr-krill-cell">
                        <strong>{timeout ? "Время вышло" : answer.canonical}</strong>
                        {answer.golden ? (
                          <span className="kr-badge kr-badge--win">золотой</span>
                        ) : null}
                      </span>
                      <span className="pb-muted">{day[mode][index]?.text ?? ""}</span>
                    </div>
                  </td>
                  <td className="kr-table__num">{share}</td>
                  <td className="kr-table__num">{signedRub(sign, answer.rub)}</td>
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
  const { day, states, played, onPlay, onAnnounce } = props;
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
  const link = `${LIVE_SITE}${KRILLIONER_PATH}`;
  return (
    <div className="kr-stack" ref={holder}>
      {results.map((result) => {
        const state = states[result.mode];
        return state === null ? null : (
          <ModeTable key={result.mode} mode={result.mode} day={day} state={state} />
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
            Сыграть «{MODE_NAMES[mode]}»
          </Button>
        </div>
      ))}
      <ShareButton
        text={() =>
          shareText(
            link,
            results.map((result) => ({
              bank: bankOf(result.mode, result.answers),
              mode: result.mode,
              steps: result.answers.map((answer) => answer.step),
            })),
          )
        }
        label="Скопировать результат"
        copied="Результат скопирован"
        manual="Скопируйте результат"
        onAnnounce={onAnnounce}
      />
      <div className="kr-row" role="group" aria-label="Картинка для шеринга">
        <Button
          variant="secondary"
          aria-pressed={!withAnswers}
          className={withAnswers ? undefined : "kr-solid"}
          onClick={() => {
            setWithAnswers(false);
          }}
        >
          Без ответов
        </Button>
        <Button
          variant="secondary"
          aria-pressed={withAnswers}
          className={withAnswers ? "kr-solid" : undefined}
          onClick={() => {
            setWithAnswers(true);
          }}
        >
          С ответами
        </Button>
      </div>
      <ShareImage
        card={() =>
          krillionerCard({ answers: withAnswers, colors, date: today(), played: results })
        }
        gameColor={GAME_COLOR}
        onAnnounce={onAnnounce}
      />
    </div>
  );
}
