import { useEffect, useRef, useState } from "react";
import type { AnimationEvent, ReactElement, SubmitEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import {
  forcedCards,
  isPlayable,
  lastPair,
  leftInGroups,
  lostAt,
  maskHint,
  WORD_GAP,
  openFirst,
  ownAnswer,
  sortCard,
  sortForced,
  submitAnswer,
  triedPartners,
  tryPair,
} from "@/lib/games/krugozor";
import { cardExtra, extrasSource } from "@/lib/games/krugozor-extras";
import type { Quiz, QuizItem, QuizState, Verdict } from "@/lib/games/krugozor";

/** How much each hidden step of a «zoom» picture is enlarged. */
export const ZOOM = [3.2, 2, 1.35];
/** How many pixels wide each hidden step of a «pixel» picture is. */
export const PIXELS = [10, 20, 40];
/** The step at which the picture is shown whole. */
export const OPEN = 3;

/**
 * The step at which one picture is shown whole: after its own steps, or at OPEN.
 * A picture with its own steps is shown whole before the answer and can still be guessed.
 *
 * @param item - The item with the picture.
 * @param mode - The reveal mode of the quiz.
 * @returns The first step that shows the picture whole.
 */
function openStep(item: QuizItem, mode: "zoom" | "pixel" | "full"): number {
  return mode === "zoom" && item.steps !== undefined ? item.steps.length : OPEN;
}

const PERCENT = 100;
/** How long after a right answer the page still follows the phone keyboard closing. */
const KEYBOARD_CLOSE_MS = 1000;

export interface BodyProps<Kind extends Quiz["engine"]> {
  /** The quiz. */
  quiz: Extract<Quiz, { engine: Kind }>;
  /** Its state. */
  state: QuizState;
  /** Saves a new state and says what happened. */
  onChange: (next: QuizState, message: string) => void;
}

/**
 * The mark next to a wrong answer: broken hearts for the hearts gone so far, a cross once the score is recorded.
 *
 * @param props - Quiz state and the key of the answer.
 * @returns The mark.
 */
export function MissMark(props: { state: QuizState; at: string }): ReactElement {
  const lost = lostAt(props.state, props.at);
  return (
    <span className="kr-miss">
      <span aria-hidden="true">{lost === 0 ? "✗" : "💔".repeat(lost)}</span>
      <span className="sr-only">
        {lost === 0 ? "неверно, не в зачёт" : `неверно, потеряно сердец: ${String(lost)}`}
      </span>
    </span>
  );
}

type Side = "left" | "right";

const COLUMN: Record<Side, { tag: string; name: string }> = {
  left: { name: "Столбец А", tag: "А" },
  right: { name: "Столбец Б", tag: "Б" },
};

/**
 * Two columns to match: pick one on each side. Found pairs gather on top;
 * a miss is marked on the two cards until the next pick, and partners already
 * missed with the picked card are crossed out.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function PairsBody(props: BodyProps<"pairs">): ReactElement {
  const { quiz, state, onChange } = props;
  const [picked, setPicked] = useState<{ side: Side; index: number } | null>(null);
  const [missed, setMissed] = useState<{ left: number; right: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const playable = isPlayable(state);
  const solved = quiz.lorder.filter((index) => state.ok[String(index)] === true);
  const open = quiz.lorder.filter((index) => state.ok[String(index)] !== true);
  const solvedCount = solved.length;
  const seen = useRef(solvedCount);
  const tried = picked === null ? [] : triedPartners(state, picked.side, picked.index);
  const last = lastPair(quiz, state);
  const join = (event: AnimationEvent<HTMLButtonElement>): void => {
    if (last !== null && event.target === event.currentTarget) {
      onChange(
        tryPair(quiz, state, last, last),
        `Последняя пара собрана: ${quiz.left[last] ?? ""}, ${quiz.right[last] ?? ""}`,
      );
    }
  };

  useEffect(() => {
    if (seen.current !== solvedCount) {
      seen.current = solvedCount;
      board.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }
  }, [solvedCount]);

  const pick = (side: Side, index: number): void => {
    if (last !== null) {
      return;
    }
    setMissed(null);
    if (picked === null || picked.side === side) {
      setPicked(picked?.side === side && picked.index === index ? null : { index, side });
      return;
    }
    const left = side === "left" ? index : picked.index;
    const right = side === "right" ? index : picked.index;
    const next = tryPair(quiz, state, left, right);
    setPicked(null);
    if (next === state) {
      return;
    }
    const pair = `${quiz.left[left] ?? ""} — ${quiz.right[right] ?? ""}`;
    if (left === right) {
      onChange(next, `Верно: ${pair}`);
    } else {
      setMissed({ left, right });
      onChange(next, `Неверно: ${pair}`);
    }
  };

  const column = (side: Side): ReactElement => {
    const labels = side === "left" ? quiz.left : quiz.right;
    const name = quiz.cols?.[side === "left" ? 0 : 1] ?? COLUMN[side].name;
    return (
      <div
        className={cx("kr-col", `kr-col--${side}`, side === "left" && quiz.pics !== undefined && "kr-col--pics")}
        role="group"
        aria-label={name}
      >
        <p className="kr-col__head" aria-hidden="true">
          <span className="kr-col__tag">{COLUMN[side].tag}</span>
          {name}
        </p>
        {(side === "left" ? quiz.lorder : quiz.rorder)
          .filter((index) => state.ok[String(index)] !== true)
          .map((index) => {
            const isTried = picked !== null && picked.side !== side && tried.includes(index);
            const isMissed = missed !== null && missed[side] === index;
            return (
              <button
                key={index}
                type="button"
                className={cx(
                  "pb-chip kr-option",
                  isTried && "kr-option--tried",
                  isMissed && "kr-option--miss",
                  index === last && "kr-option--join",
                )}
                onAnimationEnd={side === "left" && index === last ? join : undefined}
                aria-pressed={picked?.side === side && picked.index === index}
                disabled={isTried}
                onClick={() => {
                  pick(side, index);
                }}
              >
                {side === "left" && quiz.pics?.[index] !== undefined ? (
                  <PairPicture quiz={quiz} index={index} />
                ) : (
                  labels[index]
                )}
                {isTried ? <span className="sr-only"> — эту пару уже пробовали</span> : null}
                {isMissed ? <span className="sr-only"> — не пара</span> : null}
              </button>
            );
          })}
      </div>
    );
  };

  return (
    <section className="kr-match" aria-label="Соберите пары">
      {playable ? (
        <>
          <div className="kr-pairs" ref={board}>
            {column("left")}
            {column("right")}
          </div>
        </>
      ) : null}
      <div className="kr-match__done">
        <p className="kr-match__count">
          {solvedCount} / {quiz.left.length}
        </p>
        {solvedCount > 0 ? (
          <ul className="kr-match__pairs" aria-label="Собранные пары">
            {solved.map((index) => (
              <li key={index} className="kr-match__pair">
                <PairLeft quiz={quiz} index={index} />
                <span className="kr-match__b">{quiz.right[index]}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {state.wrongPairs.length > 0 ? (
          <ul className="kr-match__pairs kr-match__pairs--miss" aria-label="Неверные пары">
            {state.wrongPairs.map((pair) => {
              const [left, right] = pair.split("-").map(Number);
              return (
                <li key={pair} className="kr-match__pair">
                  <PairLeft quiz={quiz} index={left ?? -1} />
                  <span className="kr-match__b">{quiz.right[right ?? -1]}</span>
                  <MissMark state={state} at={`p${pair}`} />
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      {!playable && open.length > 0 ? (
        <div className="kr-match__done">
          <p className="kr-match__count">Не собрано</p>
          <ul className="kr-match__pairs kr-match__pairs--open" aria-label="Несобранные пары">
            {open.map((index) => (
              <li key={index} className="kr-match__pair">
                <PairLeft quiz={quiz} index={index} />
                <span className="kr-match__b">{quiz.right[index]}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {!playable && quiz.pics !== undefined ? <PicCredits quiz={quiz} /> : null}
    </section>
  );
}

/**
 * Who made the pictures of a pairs quiz, under the answers (CC BY needs the credit; one list keeps the rows small).
 *
 * @param props - The quiz.
 * @returns The folded list.
 */
function PicCredits(props: { quiz: Readonly<Extract<Quiz, { engine: "pairs" }>> }): ReactElement {
  const { quiz } = props;
  return (
    <details className="kr-credits pb-caption pb-muted">
      <summary>Источники картинок</summary>
      <ul>
        {quiz.lorder.map((index) => {
          const pic = quiz.pics?.[index];
          if (pic === undefined || pic.credit === undefined || pic.credit === "") {
            return null;
          }
          return (
            <li key={index}>
              {quiz.right[index]}:{" "}
              {pic.link === undefined || pic.link === "" ? (
                pic.credit
              ) : (
                <a className="kr-link" href={pic.link} target="_blank" rel="noopener noreferrer">
                  {pic.credit}
                  <span className="sr-only"> (в новой вкладке)</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/**
 * A left-column picture of a pairs quiz; the label stays for screen readers.
 *
 * @param props - Quiz and the left index.
 * @returns The picture.
 */
function PairPicture(props: { quiz: Readonly<Extract<Quiz, { engine: "pairs" }>>; index: number }): ReactElement {
  const { quiz, index } = props;
  const pic = quiz.pics?.[index];
  return (
    <>
      <img className="kr-pic" src={pic?.img} alt="" loading="lazy" draggable={false} />
      <span className="sr-only">{quiz.left[index]}</span>
    </>
  );
}

/**
 * The left half of a pair in the result lists: a label, or a thumbnail.
 *
 * @param props - Quiz and the left index.
 * @returns The left half.
 */
function PairLeft(props: { quiz: Readonly<Extract<Quiz, { engine: "pairs" }>>; index: number }): ReactElement {
  const { quiz, index } = props;
  const pic = quiz.pics?.[index];
  if (pic === undefined) {
    return <span className="kr-match__a">{quiz.left[index]}</span>;
  }
  return (
    <span className="kr-match__a kr-match__a--pic">
      <img className="kr-pic kr-pic--thumb" src={pic.img} alt={quiz.left[index] ?? ""} loading="lazy" />
    </span>
  );
}

/**
 * The step a player sees before the answer: one more per wrong guess.
 * Without own steps the picture stays hidden (the last step) until the answer; with them it opens.
 *
 * @param item - The item with the picture.
 * @param mode - The reveal mode of the quiz.
 * @param misses - How many wrong guesses the player has made.
 * @returns The step to draw.
 */
function revealLevel(item: QuizItem, mode: "zoom" | "pixel" | "full", misses: number): number {
  const open = openStep(item, mode);
  return Math.min(misses, open === OPEN ? OPEN - 1 : open);
}

/**
 * A «reveal» picture at one step: zoomed in or pixelated until its open step, then whole.
 * The studio shows every step of it, so what is reviewed is what players see.
 *
 * @param props - The item with the picture, the mode, the step and the label.
 * @returns The picture, or null when it fails to load.
 */
export function RevealImage(props: {
  item: QuizItem;
  mode: "zoom" | "pixel" | "full";
  level: number;
  label: string;
  /** The credit can name the answer, so it waits for it; by default it shows with the whole picture. */
  answered?: boolean;
}): ReactElement | null {
  const { item, mode, level, label } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const open = level >= openStep(item, mode);
  const answered = props.answered ?? open;
  const zoom = (mode === "zoom" ? item.steps : undefined) ?? ZOOM;
  const source = item.img ?? "";

  useEffect(() => {
    const node = canvas.current;
    if (node === null || mode !== "pixel" || open) {
      return;
    }
    const image = new Image();
    image.addEventListener("error", () => {
      setFailed(true);
    });
    image.addEventListener("load", () => {
      const width = PIXELS[level] ?? image.width;
      node.width = width;
      node.height = Math.max(1, Math.round((image.height * width) / image.width));
      node.getContext("2d")?.drawImage(image, 0, 0, node.width, node.height);
    });
    image.src = source;
  }, [source, mode, level, open]);

  const focus =
    item.focus === undefined
      ? "50% 40%"
      : `${String(item.focus[0] * PERCENT)}% ${String(item.focus[1] * PERCENT)}%`;
  if (failed) {
    return null;
  }
  return (
    <figure className="kr-answer-image">
      <div className={cx("kr-reveal", (open || mode === "full") && "kr-reveal--whole")}>
        {mode === "pixel" && !open ? (
          <canvas ref={canvas} className="kr-reveal__pixels" role="img" aria-label={label} />
        ) : (
          <img
            src={source}
            alt={label}
            loading="lazy"
            draggable={false}
            onError={() => {
              setFailed(true);
            }}
            style={cssVars({
              "--kr-focus": open ? "50% 50%" : focus,
              "--kr-zoom": mode === "zoom" && !open ? String(zoom[level] ?? 1) : "1",
            })}
          />
        )}
      </div>
      {answered && item.credit !== undefined ? (
        <figcaption className="pb-caption pb-muted">
          {item.link === undefined ? (
            item.credit
          ) : (
            <a className="kr-link" href={item.link} target="_blank" rel="noopener noreferrer">
              {item.credit}
              <span className="sr-only"> (в новой вкладке)</span>
            </a>
          )}
        </figcaption>
      ) : null}
    </figure>
  );
}

const VERDICTS: Record<Verdict, string> = {
  ignored: "",
  repeat: "Этот ответ уже пробовали",
  right: "Верно",
  wrong: "Неверно",
};

/**
 * Questions answered by typing, with a picture to recognise in the «reveal» quizzes.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function ItemsBody(props: BodyProps<"input" | "reveal">): ReactElement {
  const { quiz, state, onChange } = props;
  const [repeated, setRepeated] = useState<number | null>(null);
  const playable = isPlayable(state);
  const list = useRef<HTMLOListElement>(null);
  // Place in the list of the card just answered right: the next open question moves into it.
  const answeredSlot = useRef<number | null>(null);

  // A right answer sends its card to the bottom. On a phone the keyboard had scrolled the page down to the field, so
  // the next question would start above the screen: bring its top back under the quiz header, again once the
  // keyboard has closed.
  useEffect(() => {
    const slot = answeredSlot.current;
    answeredSlot.current = null;
    if (slot === null) {
      return;
    }
    const next = openFirst(quiz.items.length, state)[slot];
    if (next === undefined || state.ok[String(next)] !== undefined) {
      return;
    }
    const align = (): void => {
      const card = list.current?.children.item(slot);
      if (card === null || card === undefined) {
        return;
      }
      const line = document.querySelector(".kr-quizhead")?.getBoundingClientRect().bottom ?? 0;
      const top = card.getBoundingClientRect().top;
      if (top < line - 1) {
        window.scrollTo({ top: window.scrollY + top - line });
      }
    };
    align();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", align);
    window.setTimeout(() => {
      viewport?.removeEventListener("resize", align);
    }, KEYBOARD_CLOSE_MS);
  }, [quiz, state]);

  const submit = (event: SubmitEvent<HTMLFormElement>, index: number, item: QuizItem): void => {
    event.preventDefault();
    const field = event.currentTarget.querySelector<HTMLInputElement>("input");
    const checked = submitAnswer(quiz, state, index, item, field?.value ?? "");
    setRepeated(checked.verdict === "repeat" ? index : null);
    if (checked.verdict === "right" || checked.verdict === "wrong") {
      event.currentTarget.reset();
    }
    if (checked.verdict === "right") {
      answeredSlot.current = openFirst(quiz.items.length, state).indexOf(index);
    }
    onChange(checked.state, VERDICTS[checked.verdict]);
  };

  return (
    <ol className="kr-stack" ref={list}>
      {openFirst(quiz.items.length, state).map((index) => {
        const item = quiz.items[index];
        if (item === undefined) {
          return null;
        }
        const key = String(index);
        const solved = state.ok[key] === true;
        const wrong = state.guesses[key] ?? [];
        const own = solved ? ownAnswer(state, index, item) : null;
        const mask = quiz.engine === "reveal" ? maskHint(item.a, wrong.length) : "";
        const fieldId = `${quiz.id}-${key}`;
        return (
          <li key={item.q} className="kr-card">
            {quiz.engine === "reveal" && item.img !== undefined ? (
              <RevealImage
                item={item}
                mode={quiz.mode}
                level={solved || !playable ? OPEN : revealLevel(item, quiz.mode, wrong.length)}
                answered={solved || !playable}
                label={`Картинка ${String(index + 1)}`}
              />
            ) : null}
            <label className="pb-body" htmlFor={fieldId}>
              {item.q}
            </label>
            {wrong.length > 0 ? (
              <ul className="kr-guesses" aria-label="Неверные ответы">
                {wrong.map((guess) => (
                  <li key={guess}>
                    <s>{guess}</s>
                    <MissMark state={state} at={`g${key}:${guess}`} />
                  </li>
                ))}
              </ul>
            ) : null}
            {solved || !playable ? (
              <p className={cx("pb-status pb-status--md", solved ? "pb-status--ok" : "pb-muted")}>
                {solved ? <span className="pb-status__dot" aria-hidden="true" /> : null}
                {item.a}
              </p>
            ) : null}
            {own === null ? null : <p className="pb-body pb-muted kr-own">Ваш ответ: {own}</p>}
            {solved || !playable ? null : (
              <form
                className="kr-field"
                onSubmit={(event) => {
                  submit(event, index, item);
                }}
              >
                {mask === "" ? null : (
                  <p
                    className="pb-body kr-mask"
                    aria-label={`Подсказка: в ответе букв — ${String(mask.replaceAll(" ", "").length)}`}
                  >
                    {mask.split(WORD_GAP).map((word, at) => (
                      <span key={`${String(at)}:${word}`} className="kr-mask__word">
                        {word}
                      </span>
                    ))}
                  </p>
                )}
                <div className="kr-answer-row">
                  <input
                    id={fieldId}
                    name="answer"
                    className="kr-input"
                    autoComplete="off"
                    placeholder="Ваш ответ"
                  />
                  <Button type="submit" variant="secondary" className="kr-solid">
                    OK
                  </Button>
                </div>
                {repeated === index ? <p className="kr-error">Этот ответ уже пробовали</p> : null}
              </form>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Cards to sort into groups: every card is on screen at once and takes one click.
 * The line on top says how many cards of each group are still to sort.
 *
 * @param props - Quiz, state and the change handler.
 * @returns The quiz body.
 */
export function GroupsBody(props: BodyProps<"groups">): ReactElement {
  const { quiz, state, onChange } = props;
  const playable = isPlayable(state);
  const left = leftInGroups(quiz, state);
  const source = extrasSource(quiz.id);
  const forced = forcedCards(quiz, state);
  const settleForced = (event: AnimationEvent<HTMLLIElement>): void => {
    if (event.target === event.currentTarget) {
      onChange(sortForced(quiz, state), "Остальные карточки засчитаны");
    }
  };
  return (
    <>
      <p className="kr-left" aria-label="Осталось">
        {quiz.labels.map((label, group) => (
          <span key={label} className="kr-left__group">
            <b>{left[group] ?? 0}</b> {label}
          </span>
        ))}
      </p>
      <ul className="kr-sort">
        {openFirst(quiz.cards.length, state).map((index) => {
          const card = quiz.cards[index];
          if (card === undefined) {
            return null;
          }
          const result = state.ok[String(index)];
          const isForced = forced.includes(index);
          const answered = result !== undefined || !playable || isForced;
          const extra = answered && !isForced ? cardExtra(quiz.id, card.t) : null;
          return (
            <li
              key={card.t}
              className={cx(
                "kr-sortrow",
                result === true && "kr-sortrow--win",
                result === false && "kr-sortrow--miss",
                isForced && "kr-sortrow--forced",
              )}
              style={isForced ? cssVars({ "--kr-step": String(forced.indexOf(index)) }) : undefined}
              onAnimationEnd={index === forced.at(-1) ? settleForced : undefined}
            >
              <span className="kr-sortrow__text">{card.t}</span>
              {answered ? (
                <span className="kr-sortrow__label">
                  {quiz.labels[card.g]}
                  {result === false ? <MissMark state={state} at={`c${String(index)}`} /> : null}
                </span>
              ) : (
                <span className="kr-sortrow__btns">
                  {quiz.labels.map((label, group) => (
                    <Button
                      key={label}
                      variant="secondary"
                      className={cx(
                        "kr-option kr-sortrow__btn",
                        group % 2 === 0 ? "kr-sortrow__btn--first" : "kr-sortrow__btn--second",
                      )}
                      aria-label={`${card.t}: ${label}`}
                      onClick={() => {
                        const right = card.g === group;
                        onChange(sortCard(quiz, state, index, right), right ? "Верно" : "Неверно");
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </span>
              )}
              {extra?.note === undefined ? null : (
                <span className="kr-sortrow__note">
                  {extra.note}
                  {extra.link === undefined ? null : (
                    <>
                      {" "}
                      <a
                        className="kr-link"
                        href={extra.link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {extra.link.label}
                        <span className="sr-only"> (в новой вкладке)</span>
                      </a>
                    </>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {source === null ? null : <p className="pb-caption pb-muted">{source}</p>}
    </>
  );
}
