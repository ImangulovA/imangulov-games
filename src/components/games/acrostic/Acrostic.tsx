import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement, ReactNode, SubmitEvent } from "react";

import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import {
  acrosticDaySchema,
  acrosticStateSchema,
  answerWords,
  breakPoints,
  capacityOf,
  giveUp,
  shareSquares,
  guess,
  isComplete,
  longestWord,
  newAcrosticState,
  parseFact,
  splitWord,
} from "@/lib/games/acrostic";
import type { AcrosticDay, AcrosticState, AcrosticVerdict, FactToken } from "@/lib/games/acrostic";
import { gameDayQuery } from "@/lib/games/day-data";
import { fromLatinKeys } from "@/lib/games/latin-keys";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";
import { akrosstihLegacyResult } from "@/lib/legacy/akrosstih";

const GAME = hubGame("akrosstih");
const RULES = [
  "В сетке спрятан текст. Каждая буква в нём пронумерована.",
  "Подсказки решаются в любом порядке: буквы ответа встают на свои номера в тексте.",
  "Поле ввода одно: ответ на любую подсказку, слово из текста или ключ целиком.",
  "Ключ складывается из первых букв ответов. Угаданный ключ открывает первую букву каждого ответа.",
  "Верный ответ засчитывается сам, как только допечатан. Неверный не штрафуется.",
  "Ё и е не различаются, регистр не важен.",
];
const MESSAGES: Record<AcrosticVerdict, string> = {
  already: "Уже открыто",
  answer: "Ответ открыт",
  key: "Ключ разгадан: открыты первые буквы ответов",
  miss: "Нет такого слова",
  wait: "",
  word: "Слово открыто",
};

function Cell(props: {
  cell: number;
  letter: string;
  open: boolean;
  done: boolean;
  initial?: boolean;
}): ReactElement {
  return (
    <span
      className={cx(
        "kr-acro__cell",
        props.initial === true && "kr-acro__cell--initial",
        props.open && "kr-acro__cell--open",
        props.done && "kr-acro__cell--done",
      )}
    >
      <span className="kr-acro__num">{props.cell}</span>
      {props.open ? props.letter : ""}
    </span>
  );
}

function Glyphs(props: {
  word: ReadonlyArray<FactToken>;
  known: ReadonlyArray<number>;
  done: boolean;
  initial?: number | undefined;
}): ReactElement {
  return (
    <>
      {props.word.map((token, at) =>
        token.kind === "cell" ? (
          <Cell
            key={token.cell}
            cell={token.cell}
            letter={token.letter}
            open={props.known.includes(token.cell)}
            done={props.done}
            initial={token.cell === props.initial}
          />
        ) : (
          <span key={`glyph-${String(at)}`} className="kr-acro__glyph">
            {token.glyph}
          </span>
        ),
      )}
    </>
  );
}

function spoken(letters: ReadonlyArray<{ letter: string; open: boolean }>): string {
  const open = letters.filter((each) => each.open).length;
  if (open === letters.length) {
    return letters.map((each) => each.letter).join("");
  }
  const cells = letters.map((each) => (each.open ? each.letter : "пусто")).join(", ");
  return `${String(letters.length)} букв: ${cells}`;
}

type Hyphenate = (text: string) => string;

interface Lines {
  /** Callback ref for the element whose content width is one line. */
  measure: (node: HTMLElement | null) => void;
  /** Pieces of a word, one per line; one piece unless the word is too long for a line at the smallest cell. */
  piecesOf: (word: ReadonlyArray<FactToken>) => Array<Array<FactToken>>;
  /** Longest piece, for `--kr-acro-longest`. */
  longest: number;
}

function useHyphenate(needed: boolean): Hyphenate | null {
  const [loaded, setLoaded] = useState<{ run: Hyphenate } | null>(null);
  useEffect(() => {
    if (!needed || loaded !== null) {
      return;
    }
    void import("hyphen/ru").then((module) => {
      const run: Hyphenate = (text) => module.default.hyphenateSync(text, { hyphenChar: "|" });
      setLoaded({ run });
      return run;
    });
  }, [needed, loaded]);
  return loaded?.run ?? null;
}

function useLines(words: ReadonlyArray<ReadonlyArray<FactToken>>): Lines {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [capacity, setCapacity] = useState<number | null>(null);
  useEffect(() => {
    const observer =
      node === null
        ? null
        : new ResizeObserver((entries) => {
            const width = entries[0]?.contentRect.width;
            if (width !== undefined && width > 0) {
              setCapacity(capacityOf(width));
            }
          });
    if (node !== null) {
      observer?.observe(node);
    }
    return () => {
      observer?.disconnect();
    };
  }, [node]);
  const hyphenate = useHyphenate(capacity !== null && words.some((word) => word.length > capacity));
  const piecesOf = (word: ReadonlyArray<FactToken>): Array<Array<FactToken>> =>
    capacity === null || hyphenate === null || word.length <= capacity
      ? [[...word]]
      : splitWord(word, capacity, breakPoints(word, hyphenate));
  return {
    longest: longestWord(words.flatMap((word) => piecesOf(word))),
    measure: setNode,
    piecesOf,
  };
}

function Fact(props: { day: AcrosticDay; state: AcrosticState; done: boolean }): ReactElement {
  const words = parseFact(props.day.fact);
  const lines = useLines(words);
  return (
    <div
      ref={lines.measure}
      className="kr-acro__fact"
      role="group"
      aria-label="Скрытый текст"
      style={cssVars({ "--kr-acro-longest": lines.longest })}
    >
      {words.map((word) => {
        const letters = word.flatMap((token) =>
          token.kind === "cell"
            ? [{ letter: token.letter, open: props.state.known.includes(token.cell) }]
            : [],
        );
        const first = word.find((token) => token.kind === "cell");
        const pieces = lines.piecesOf(word);
        return (
          <span
            key={first?.kind === "cell" ? first.cell : word.length}
            className={pieces.length > 1 ? "kr-acro__split" : "kr-acro__word"}
            role="img"
            aria-label={spoken(letters)}
          >
            {pieces.length > 1 ? (
              pieces.map((piece, at) => (
                <span key={at} className="kr-acro__word">
                  <Glyphs word={piece} known={props.state.known} done={props.done} />
                </span>
              ))
            ) : (
              <Glyphs word={word} known={props.state.known} done={props.done} />
            )}
          </span>
        );
      })}
    </div>
  );
}

function KeyRow(props: { day: AcrosticDay; state: AcrosticState }): ReactElement {
  const letters = props.day.clues.map((clue) => {
    const cell = clue.cells[0];
    return cell !== undefined && props.state.known.includes(cell) ? (clue.answer[0] ?? "") : "";
  });
  return (
    <p className="kr-acro__key">
      <span className="pb-caption pb-muted">Ключ</span>
      <span className="kr-acro__keyline" role="img" aria-label={`Ключ: ${spokenKey(letters)}`}>
        {letters.map((letter, index) => (
          <span
            key={index}
            className={cx("kr-acro__keycell", letter !== "" && "kr-acro__keycell--open")}
          >
            {letter}
          </span>
        ))}
      </span>
    </p>
  );
}

function spokenKey(letters: ReadonlyArray<string>): string {
  return letters.map((letter) => (letter === "" ? "пусто" : letter)).join(", ");
}

function Clues(props: { day: AcrosticDay; state: AcrosticState }): ReactElement {
  const words = props.day.clues.flatMap((clue) => answerWords(clue));
  const lines = useLines(words);
  return (
    <ol
      className="kr-stack kr-acro__clues"
      aria-label="Подсказки"
      style={cssVars({ "--kr-acro-longest": lines.longest })}
    >
      {props.day.clues.map((clue, position) => {
        const letters = clue.cells.map((cell, index) => ({
          cell,
          letter: clue.answer[index] ?? "",
          open: props.state.known.includes(cell),
        }));
        const solved = letters.every((each) => each.open);
        return (
          <li
            key={clue.clue}
            ref={position === 0 ? lines.measure : undefined}
            className="kr-card kr-acro__clue"
          >
            <span className="pb-body">{clue.clue}</span>
            <span className="kr-acro__answer" role="img" aria-label={`Ответ, ${spoken(letters)}`}>
              {answerWords(clue)
                .flatMap((word) => lines.piecesOf(word))
                .map((word, at) => (
                  <span key={at} className="kr-acro__word">
                    <Glyphs
                      word={word}
                      known={props.state.known}
                      done={solved}
                      initial={clue.cells[0]}
                    />
                  </span>
                ))}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Result(props: {
  day: AcrosticDay;
  dayIndex: number;
  state: AcrosticState;
  onAnnounce: (text: string) => void;
}): ReactElement {
  const { day, dayIndex, state, onAnnounce } = props;
  const letters = day.clues.reduce((sum, clue) => sum + clue.cells.length, 0);
  const summary = state.gaveUp
    ? `🏳 ${String(state.knownBeforeGiveUp ?? 0)}/${String(letters)} букв`
    : "✅";
  const squares = shareSquares(day, state);
  return (
    <>
      <p
        className={cx("pb-status pb-status--lg", state.gaveUp ? "pb-status--bad" : "pb-status--ok")}
      >
        <span className="pb-status__dot" aria-hidden="true" />
        {state.gaveUp ? "Ответы открыты" : "🔤 Акросстих решён"}
      </p>
      <div className="kr-answer">
        <p className="pb-question">{day.fact}</p>
        <p className="pb-body">
          Ключ: <strong>{day.key}</strong>
          {day.key_note === null || day.key_note === undefined ? "" : ` — ${day.key_note}`}
        </p>
        {day.source === null || day.source === undefined ? null : (
          <p className="pb-body">
            Источник:{" "}
            <a className="kr-link" href={day.source.url} target="_blank" rel="noreferrer">
              {day.source.title}
              <span className="sr-only"> (откроется в новой вкладке)</span>
            </a>
          </p>
        )}
      </div>
      <ShareButton
        text={`${LIVE_SITE}${GAME.path} #${String(dayIndex)} -- ${summary}\n${squares}`}
        label="Поделиться"
        copied="Скопировано!"
        manual="Скопируйте результат вручную:"
        onAnnounce={onAnnounce}
      />
    </>
  );
}

/**
 * Acrostic of the day: clue answers fill a hidden fact letter by letter.
 *
 * @param props - The day asked for in the address, if any; today otherwise.
 * @returns The game page.
 */
export function Acrostic(props: { requestedDay?: number }): ReactElement {
  const store = useGameDay(GAME.id, GAME.anchor, acrosticStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery("acrosstikh", store.day ?? 0, acrosticDaySchema),
    enabled: store.day !== null,
  });
  const [text, setText] = useState("");
  const [held, setHeld] = useState("");
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const day = query.data;
  const state = store.state ?? newAcrosticState();
  const done = day !== undefined && isComplete(day, state);

  const attempt = (puzzle: AcrosticDay, typed: string, final: boolean): void => {
    const result = guess(puzzle, state, typed, final, held);
    setText(result.text);
    setHeld(result.held);
    if (result.verdict !== "wait") {
      setMessage(MESSAGES[result.verdict]);
    }
    if (result.verdict === "miss") {
      mascotReact("akrosstih", "bad");
    } else if (result.state !== state) {
      mascotReact("akrosstih", isComplete(puzzle, result.state) ? "win" : "good");
    }
    if (result.state !== state) {
      const finished = isComplete(puzzle, result.state);
      store.save(
        result.state,
        finished ? "решён" : undefined,
        finished ? akrosstihLegacyResult(result.state, puzzle) : undefined,
      );
    }
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      На этот день акросстиха нет.
    </p>
  );
  if (day !== undefined && store.day !== null) {
    body = (
      <>
        {done ? (
          <Result day={day} dayIndex={store.day} state={state} onAnnounce={setMessage} />
        ) : null}
        <Fact day={day} state={state} done={done} />
        {done ? null : <KeyRow day={day} state={state} />}
        <Clues day={day} state={state} />
        {done ? null : (
          <form
            className="kr-form kr-acro__form"
            onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
              event.preventDefault();
              attempt(day, text, true);
            }}
          >
            <label className="pb-caption" htmlFor="acrostic-guess">
              Ответ, слово из текста или ключ
            </label>
            <div className="kr-answer-row">
              <input
                id="acrostic-guess"
                className="kr-input"
                value={text}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby="acrostic-verdict"
                onChange={(event) => {
                  attempt(day, fromLatinKeys(event.target.value), false);
                }}
              />
            </div>
            <p id="acrostic-verdict" className="pb-body pb-muted kr-acro__verdict">
              {message}
            </p>
          </form>
        )}
        {done ? (
          <p className="pb-body">
            <Link className="kr-link" to="/">
              Сыграть в другие игры дня
            </Link>
          </p>
        ) : (
          <div className="kr-row">
            <Button
              variant="secondary"
              onClick={() => {
                if (confirming) {
                  setConfirming(false);
                  setMessage("Ответы открыты");
                  const given = giveUp(day, state);
                  store.save(given, "ответы открыты", akrosstihLegacyResult(given, day));
                } else {
                  setConfirming(true);
                }
              }}
            >
              {confirming ? "Показать ответы — подтвердить" : "Показать ответы"}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <GameShell
      game={GAME}
      day={store.day}
      ready={store.ready && (day !== undefined || query.isError)}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      rules={
        <ol className="kr-rules pb-body">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={done ? "end" : "play"}
      announcement={message}
      overlay={done && !state.gaveUp ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
