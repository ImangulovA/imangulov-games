import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { KeyboardEvent, ReactElement, ReactNode, SubmitEvent } from "react";

import { DayNav } from "@/components/games/DayNav";
import { GameShell } from "@/components/games/GameShell";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { trackHelp } from "@/lib/analytics";
import { useClueOrder } from "@/lib/results/clue-order";
import { leadCup } from "@/lib/results/lead";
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
  closedLetters,
  clueOfCell,
  giveUp,
  shareSquares,
  guess,
  isComplete,
  keyWords,
  longestWord,
  newAcrosticState,
  parseFact,
  revealClue,
  revealLetter,
  splitWord,
} from "@/lib/games/acrostic";
import type { AcrosticDay, AcrosticState, AcrosticVerdict, FactToken } from "@/lib/games/acrostic";
import { gameDayQuery } from "@/lib/games/day-data";
import { fromLatinKeys } from "@/lib/games/latin-keys";
import { hubGame, LIVE_SITE } from "@/lib/hub/games";
import { akrosstihLegacyResult } from "@/lib/legacy/akrosstih";
import { acrosticCard } from "@/lib/share-image/acrostic";
import { withArticleOutline } from "@/lib/share-image/outline-load";

const GAME = hubGame("akrosstih");
const GAME_LEGACY_ID = "acrostic-ru";
const RULES = [
  "В сетке спрятан текст. Каждая буква в нём пронумерована.",
  "Подсказки решаются в любом порядке: буквы ответа встают на свои номера в тексте.",
  "Нажатие на клетку текста ведёт к подсказке, в ответ на которую входит эта буква.",
  "Поле ввода одно. В него можно вводить не только ответы на подсказки, но и любое слово из текста и ключ целиком: их буквы тоже открываются.",
  "Ключ складывается из первых букв ответов. Угаданный ключ открывает первую букву каждого ответа.",
  "Верный ответ засчитывается сам, как только допечатан. Неверный не штрафуется.",
  "Застряли: нажмите на клетку и «Открыть букву» (+1 минута к итогу) или «Открыть слово» (+1 минута за каждую закрытую букву ответа).",
  "Ё и е не различаются, регистр не важен.",
];
const RANKING = [
  "Главное: решить без «Показать ответы». Кто открыл ответы, остаётся без места.",
  "Среди решивших выше тот, у кого меньше итог: время плюс 1 минута за каждую букву, открытую подсказкой. Время идёт с первой попытки и только пока игра открыта на экране.",
  "Неверные попытки и число попыток на место не влияют.",
];
const MESSAGES: Record<AcrosticVerdict, string> = {
  already: "Уже открыто",
  answer: "Ответ открыт",
  part: "Часть ответа открыта",
  key: "Ключ разгадан: открыты первые буквы ответов",
  miss: "Нет такого слова",
  wait: "",
  word: "Слово открыто",
};

interface Pick {
  /** Cell of the fact the player tapped. */
  cell: number;
  /** Clue whose answer holds that cell, or null when none does. */
  clue: number | null;
  /** Counter of taps, so a second tap on the same cell scrolls again. */
  tap: number;
  /** Tapped in the answer of a clue: the clue is on screen already, nothing scrolls. */
  inClue: boolean;
}

interface Picking {
  /** Cell that takes the Tab stop of the fact. */
  roving: number;
  /** Opens the clue of a cell. */
  onPick: (cell: number) => void;
}

function Cell(props: {
  cell: number;
  letter: string;
  open: boolean;
  done: boolean;
  initial?: boolean;
  picked: boolean;
  picking?: Picking | undefined;
}): ReactElement {
  const className = cx(
    "kr-acro__cell",
    props.initial === true && "kr-acro__cell--initial",
    props.open && "kr-acro__cell--open",
    props.done && "kr-acro__cell--done",
    props.picked && "kr-acro__cell--picked",
  );
  const inside = (
    <>
      <span className="kr-acro__num" aria-hidden={props.picking === undefined ? undefined : true}>
        {props.cell}
      </span>
      {props.open ? props.letter : ""}
    </>
  );
  if (props.picking === undefined) {
    return <span className={className}>{inside}</span>;
  }
  const picking = props.picking;
  return (
    <button
      type="button"
      className={cx(className, "kr-acro__pick")}
      data-cell={props.cell}
      tabIndex={picking.roving === props.cell ? 0 : -1}
      aria-label={`${String(props.cell)}: ${props.open ? props.letter : "пусто"}`}
      aria-pressed={props.picked}
      onClick={() => {
        picking.onPick(props.cell);
      }}
    >
      {inside}
    </button>
  );
}

function Glyphs(props: {
  word: ReadonlyArray<FactToken>;
  known: ReadonlyArray<number>;
  done: boolean;
  initial?: number | undefined;
  picked?: number | undefined;
  picking?: Picking | undefined;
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
            picked={token.cell === props.picked}
            picking={props.picking}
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

function rovingStep(key: string, cell: number, last: number): number | null {
  if (key === "ArrowRight" || key === "ArrowDown") {
    return Math.min(cell + 1, last);
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return Math.max(cell - 1, 1);
  }
  if (key === "Home") {
    return 1;
  }
  return key === "End" ? last : null;
}

function Fact(props: {
  day: AcrosticDay;
  state: AcrosticState;
  done: boolean;
  pick: Pick | null;
  onPick: (cell: number) => void;
}): ReactElement {
  const words = parseFact(props.day.fact);
  const lines = useLines(words);
  const [roving, setRoving] = useState(1);
  const last = words
    .flat()
    .reduce((most, token) => (token.kind === "cell" ? Math.max(most, token.cell) : most), 1);
  const picking: Picking = {
    onPick: (cell) => {
      setRoving(cell);
      props.onPick(cell);
    },
    roving,
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const next = rovingStep(event.key, roving, last);
    if (next === null) {
      return;
    }
    event.preventDefault();
    setRoving(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-cell="${String(next)}"]`)?.focus();
  };
  return (
    <div
      ref={lines.measure}
      className="kr-acro__fact"
      role="group"
      aria-label="Скрытый текст: клетка ведёт к своей подсказке"
      style={cssVars({ "--kr-acro-longest": lines.longest })}
      onKeyDown={onKeyDown}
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
            role="group"
            aria-label={spoken(letters)}
          >
            {pieces.length > 1 ? (
              pieces.map((piece, at) => (
                <span key={at} className="kr-acro__word">
                  <Glyphs
                    word={piece}
                    known={props.state.known}
                    done={props.done}
                    picked={props.pick?.cell}
                    picking={picking}
                  />
                </span>
              ))
            ) : (
              <Glyphs
                word={word}
                known={props.state.known}
                done={props.done}
                picked={props.pick?.cell}
                picking={picking}
              />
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

function KeyBlock(props: { day: AcrosticDay }): ReactElement {
  const note = props.day.key_note;
  return (
    <section className="kr-acro__keyblock" aria-label="Ключ">
      <p className="kr-acro__key">
        <span className="pb-caption pb-muted">Ключ</span>
        <span className="kr-acro__keywords" role="img" aria-label={props.day.key}>
          {keyWords(props.day.key).map((word, at) => (
            <span key={at} className="kr-acro__keyline">
              {word.map((letter, index) => (
                <span key={index} className="kr-acro__keycell kr-acro__keycell--open">
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </span>
      </p>
      {note === null || note === undefined ? null : (
        <span className="pb-body pb-muted">{note}</span>
      )}
    </section>
  );
}

function spokenKey(letters: ReadonlyArray<string>): string {
  return letters.map((letter) => (letter === "" ? "пусто" : letter)).join(", ");
}

function Clues(props: {
  day: AcrosticDay;
  state: AcrosticState;
  pick: Pick | null;
  onPick: ((cell: number) => void) | undefined;
}): ReactElement {
  const words = props.day.clues.flatMap((clue) => answerWords(clue));
  const lines = useLines(words);
  // Answer cells are tapped to pick a letter for «Открыть букву»; the keyboard picks in the fact (roving).
  const onPick = props.onPick;
  const picking: Picking | undefined = onPick === undefined ? undefined : { onPick, roving: -1 };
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
        const picked = props.pick?.clue === position;
        return (
          <li
            key={clue.clue}
            id={`acrostic-clue-${String(position)}`}
            ref={position === 0 ? lines.measure : undefined}
            className={cx("kr-card kr-acro__clue", picked && "kr-acro__clue--picked")}
            tabIndex={-1}
            aria-current={picked ? "true" : undefined}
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
                      picked={picked ? props.pick?.cell : undefined}
                      picking={solved ? undefined : picking}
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

/**
 * «Раньше всех ... позже всех ...»: which clue the day's players open first and last on average, once enough of
 * them have a recorded order.
 *
 * @param props - The puzzle and its index.
 * @param props.day - The puzzle.
 * @param props.dayIndex - Day index.
 * @returns The line, or nothing.
 */
function ClueOrderLine(props: { day: AcrosticDay; dayIndex: number }): ReactElement | null {
  const { day, dayIndex } = props;
  const order = useClueOrder(GAME_LEGACY_ID, dayIndex, day.clues.length);
  const first = order === null ? undefined : day.clues[order.first];
  const last = order === null ? undefined : day.clues[order.last];
  if (order === null || first === undefined || last === undefined) {
    return null;
  }
  return (
    <p className="pb-body">
      Раньше всех отгадывают «{first.answer}», позже всех «{last.answer}» (в среднем по{" "}
      {String(order.players)} игрокам)
    </p>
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
  const hints = state.hinted.length;
  const solved = hints > 0 ? `✅ (подсказок: ${String(hints)})` : "✅";
  const summary = state.gaveUp
    ? `🏳 ${String(state.knownBeforeGiveUp ?? 0)}/${String(letters)} букв`
    : solved;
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
      <ClueOrderLine day={day} dayIndex={dayIndex} />
      <ShareButton
        text={({ leading, topTenth }) =>
          `${LIVE_SITE}${GAME.path} #${String(dayIndex)} -- ${summary}${leadCup(leading, topTenth)}\n${squares}`
        }
        label="Поделиться"
        copied="Скопировано!"
        manual="Скопируйте результат вручную:"
        onAnnounce={onAnnounce}
      />
      <ShareImage
        card={({ elapsedMs, leading }) =>
          acrosticCard({ day, dayIndex, elapsedMs, leading, state })
        }
        gameColor={GAME.color}
        enrich={(card) => withArticleOutline(card, day.source?.url)}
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
  const [pick, setPick] = useState<Pick | null>(null);
  const day = query.data;
  useEffect(() => {
    if (pick === null || pick.clue === null || pick.inClue) {
      return;
    }
    const item = document.querySelector<HTMLElement>(`#acrostic-clue-${String(pick.clue)}`);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    item?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    item?.focus({ preventScroll: true });
  }, [pick]);
  const pickAt =
    (inClue: boolean) =>
    (cell: number): void => {
      if (day !== undefined) {
        setPick({ cell, clue: clueOfCell(day, cell), inClue, tap: (pick?.tap ?? 0) + 1 });
      }
    };
  const onPick = pickAt(false);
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
      commit(puzzle, result.state);
    }
  };

  const commit = (puzzle: AcrosticDay, next: AcrosticState): void => {
    const finished = isComplete(puzzle, next);
    if (finished) {
      setPick(null);
    }
    store.save(
      next,
      finished ? "решён" : undefined,
      finished ? akrosstihLegacyResult(next, puzzle) : undefined,
    );
  };

  const hint = (puzzle: AcrosticDay, word: boolean): void => {
    setConfirming(false);
    const cell = pick?.cell;
    const clue = pick?.clue ?? null;
    if (cell === undefined || (state.known.includes(cell) && !word)) {
      setMessage("Сначала нажмите на пустую клетку в тексте или в ответе");
      return;
    }
    if (word && (clue === null || closedLetters(puzzle, state, clue) === 0)) {
      setMessage("Сначала нажмите на клетку ответа, который ещё не открыт");
      return;
    }
    const cost = word && clue !== null ? closedLetters(puzzle, state, clue) : 1;
    const next =
      word && clue !== null ? revealClue(puzzle, state, clue) : revealLetter(puzzle, state, cell);
    setMessage(word ? `Слово открыто: +${String(cost)} мин` : "Буква открыта: +1 мин");
    trackHelp("hint_used", GAME.id, store.day, word ? "word" : "letter", { letters: cost });
    commit(puzzle, next);
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      На этот день акросстиха нет.
    </p>
  );
  if (day !== undefined && store.day !== null) {
    body = (
      <>
        {done ? <KeyBlock day={day} /> : null}
        {done ? (
          <Result day={day} dayIndex={store.day} state={state} onAnnounce={setMessage} />
        ) : null}
        <Fact day={day} state={state} done={done} pick={pick} onPick={onPick} />
        {done ? null : <KeyRow day={day} state={state} />}
        <Clues day={day} state={state} pick={pick} onPick={done ? undefined : pickAt(true)} />
        {done ? null : (
          <form
            className="kr-form kr-acro__form"
            onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
              // Enter does nothing: everything opens while typing (owner, 2026-12-11).
              event.preventDefault();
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
          <DayNav game={GAME} day={store.day} />
        ) : (
          <div className="kr-row">
            <Button
              variant="secondary"
              onClick={() => {
                hint(day, false);
              }}
            >
              Открыть букву +1 мин
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                hint(day, true);
              }}
            >
              {pick?.clue === null ||
              pick?.clue === undefined ||
              closedLetters(day, state, pick.clue) === 0
                ? "Открыть слово"
                : `Открыть слово +${String(closedLetters(day, state, pick.clue))} мин`}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (confirming) {
                  setConfirming(false);
                  setPick(null);
                  setMessage("Ответы открыты");
                  const given = giveUp(day, state);
                  trackHelp("answer_revealed", GAME.id, store.day, "all");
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
        <>
          <ol className="kr-rules pb-body">
            {RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
          <p className="pb-caption pb-muted">Место в таблице итогов</p>
          <ol className="kr-rules pb-body">
            {RANKING.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </>
      }
      phase={done ? "end" : "play"}
      announcement={message}
      overlay={done && !state.gaveUp ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
