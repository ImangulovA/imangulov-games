import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { Loader } from "@/components/games/Loader";
import { OPEN, PIXELS, RevealImage, ZOOM } from "@/components/games/krugozor/QuizBodies";
import { useAccount } from "@/hooks/use-account";
import type { QuizItem } from "@/lib/games/krugozor";
import {
  CANDIDATE_DAY,
  KIND_LABEL,
  MARK_LABEL,
  MARKS,
  MAX_COMMENT,
  QUESTION_GAMES,
  QUESTION_KINDS,
  STUDIO_GAMES,
  countMarks,
  fetchMarks,
  fetchOwnQuestions,
  fetchPack,
  fetchPacks,
  markKey,
  newOwnId,
  pickDay,
  saveMark,
  saveOwnQuestion,
  splitAnswer,
} from "@/lib/studio/review";
import type {
  Mark,
  OwnQuestion,
  QuestionKind,
  Read,
  ReadError,
  ReviewMark,
  ReviewPack,
  ReviewPuzzle,
} from "@/lib/studio/review";

/** Marks offered on main rows and on the whole puzzle; reserve rows also get «в». */
const ROW_MARKS = MARKS.filter((each) => each !== "в");
const COMMENT_DELAY_MS = 1200;
const EMPTY: ReviewMark = { comment: "", mark: "" };

type SaveState = "saving" | "saved" | "error";

interface RowKey {
  day: number;
  puzzle: string;
  item: string;
}

interface Store {
  marks: ReadonlyMap<string, ReviewMark>;
  saves: ReadonlyMap<string, SaveState>;
  save: (key: RowKey, value: ReviewMark) => void;
}

const ERROR_TEXT: Readonly<Record<ReadError, string>> = {
  failed: "Не получилось загрузить. Обновите страницу.",
  forbidden: "Эта страница только для владельца сайта.",
  "signed-out": "Войдите в аккаунт владельца на главной странице.",
};

function MarkButtons(props: {
  value: Mark;
  options: ReadonlyArray<Exclude<Mark, "">>;
  onPick: (mark: Mark) => void;
}): ReactElement {
  return (
    <div className="st-marks" role="group" aria-label="Оценка">
      {props.options.map((each) => (
        <button
          key={each}
          type="button"
          className="st-mark"
          aria-pressed={props.value === each}
          title={MARK_LABEL[each]}
          onClick={() => {
            props.onPick(props.value === each ? "" : each);
          }}
        >
          {each}
        </button>
      ))}
    </div>
  );
}

function CommentBox(props: { value: string; onSave: (comment: string) => void }): ReactElement {
  const { value, onSave } = props;
  const [draft, setDraft] = useState(value);
  const timer = useRef<number | null>(null);
  const flush = useCallback(
    (text: string): void => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (text.trim() !== value) {
        onSave(text);
      }
    },
    [onSave, value],
  );
  useEffect(
    () => (): void => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    [],
  );
  return (
    <textarea
      className="st-comment"
      rows={1}
      maxLength={MAX_COMMENT}
      value={draft}
      placeholder="комментарий"
      aria-label="Комментарий"
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        if (timer.current !== null) {
          window.clearTimeout(timer.current);
        }
        timer.current = window.setTimeout(() => {
          flush(text);
        }, COMMENT_DELAY_MS);
      }}
      onBlur={() => {
        flush(draft);
      }}
    />
  );
}

function SaveMark(props: { state: SaveState | undefined }): ReactElement {
  const text = { error: "не сохранилось", saved: "сохранено", saving: "…" };
  return (
    <span className={`st-save st-save--${props.state ?? "none"}`} aria-live="polite">
      {props.state === undefined ? "" : text[props.state]}
    </span>
  );
}

type RevealMode = "zoom" | "pixel";

/** Default focus of a «zoom» picture, as in the game. */
const DEFAULT_FOCUS = "50% 40%";
const PERCENT = 100;

function revealMode(puzzle: ReviewPuzzle): RevealMode | undefined {
  if (puzzle.engine !== "reveal") {
    return undefined;
  }
  return puzzle.mode === "zoom" || puzzle.mode === "pixel" ? puzzle.mode : undefined;
}

/**
 * Every step a player can see of one «reveal» picture, drawn by the game's own component.
 *
 * @param props - The picture, the mode, its focus and its row number.
 * @returns A strip of the hidden steps and the whole picture.
 */
function RevealSteps(props: {
  image: string;
  mode: RevealMode;
  focus?: readonly [number, number] | undefined;
  steps?: readonly number[] | undefined;
  no: string;
}): ReactElement {
  const { image, mode, focus, steps, no } = props;
  const item: QuizItem =
    focus === undefined
      ? { a: "", img: image, q: "" }
      : { a: "", focus: [focus[0], focus[1]], img: image, q: "" };
  const hidden =
    mode === "zoom"
      ? ZOOM.map((each) => `×${String(each)}`)
      : PIXELS.map((each) => `${String(each)} px`);
  const where =
    focus === undefined
      ? `${DEFAULT_FOCUS} (по умолчанию)`
      : `${String(focus[0] * PERCENT)}% ${String(focus[1] * PERCENT)}%`;
  return (
    <div className="st-steps">
      <ol className="st-steps__list">
        {[...hidden, "целиком"].map((label, level) => (
          <li key={label} className="st-steps__step">
            <RevealImage
              item={item}
              mode={mode}
              level={Math.min(level, OPEN)}
              label={`Картинка ${no}, шаг ${String(level + 1)}`}
            />
            <span className="st-note">
              {level < OPEN ? `шаг ${String(level + 1)}: ${label}` : label}
            </span>
          </li>
        ))}
      </ol>
      {mode === "zoom" ? <span className="st-note">фокус {where}</span> : null}
      {mode === "zoom" && steps !== undefined ? (
        <span className="st-note">в игре: {gameSteps(steps)}, после первой ошибки целиком</span>
      ) : null}
    </div>
  );
}

/**
 * The steps a picture shows in the game, as the studio numbers them.
 *
 * @param steps - The picture's own zoom factors.
 * @returns For example «шаг 2».
 */
function gameSteps(steps: readonly number[]): string {
  return steps
    .map((each) =>
      ZOOM.includes(each) ? `шаг ${String(ZOOM.indexOf(each) + 1)}` : `×${String(each)}`,
    )
    .join(", ");
}

function ReviewRow(props: {
  store: Store;
  rowKey: RowKey;
  no: string;
  task: string;
  answer: string;
  note?: string | undefined;
  image?: string | undefined;
  reveal?: RevealMode | undefined;
  focus?: readonly [number, number] | undefined;
  steps?: readonly number[] | undefined;
  reserve?: boolean;
}): ReactElement {
  const { store, rowKey } = props;
  const key = markKey(rowKey.day, rowKey.puzzle, rowKey.item);
  const value = store.marks.get(key) ?? EMPTY;
  const { main, variants } = splitAnswer(props.answer);
  const marked = value.mark !== "" && value.mark !== "ok";
  const className = [
    "st-row",
    props.reserve === true && "st-row--reserve",
    marked && "st-row--marked",
  ]
    .filter((each) => each !== false)
    .join(" ");
  return (
    <tr className={className}>
      <td className="st-no">{props.no}</td>
      <td className="st-task">
        {props.image !== undefined && props.reveal !== undefined ? (
          <RevealSteps
            image={props.image}
            mode={props.reveal}
            focus={props.focus}
            steps={props.steps}
            no={props.no}
          />
        ) : props.image === undefined ? null : (
          <a href={props.image} target="_blank" rel="noreferrer">
            <img className="st-thumb" src={props.image} alt={props.task} loading="lazy" />
          </a>
        )}
        <span>{props.task}</span>
        {props.note === undefined ? null : <span className="st-note">{props.note}</span>}
      </td>
      <td className="st-answer">
        {main}
        {variants.length > 0 ? <span className="st-note">{variants.join(", ")}</span> : null}
      </td>
      <td className="st-cell-mark">
        <MarkButtons
          value={value.mark}
          options={props.reserve === true ? MARKS : ROW_MARKS}
          onPick={(mark) => {
            store.save(rowKey, { ...value, mark });
          }}
        />
        <SaveMark state={store.saves.get(key)} />
      </td>
      <td className="st-cell-comment">
        <CommentBox
          key={key}
          value={value.comment}
          onSave={(comment) => {
            store.save(rowKey, { ...value, comment: comment.trim() });
          }}
        />
      </td>
    </tr>
  );
}

function PuzzleBlock(props: { store: Store; day: number; puzzle: ReviewPuzzle }): ReactElement {
  const { store, day, puzzle } = props;
  const difficulty =
    puzzle.difficulty === "" ? undefined : `сложность ${String(puzzle.difficulty)}`;
  const facts = [puzzle.engine, puzzle.section, difficulty, puzzle.mode]
    .filter((each) => each !== undefined && each !== "")
    .join(" · ");
  const row = (item: string): RowKey => ({ day, item, puzzle: puzzle.id });
  return (
    <section className="st-puzzle">
      <header className="st-puzzle__head">
        <h3 className="st-puzzle__title">
          {day === CANDIDATE_DAY ? "" : `${String(puzzle.n)}. `}
          {puzzle.title} <span className="st-note">{puzzle.id}</span>
        </h3>
        <p className="st-note">{facts}</p>
        <p>{puzzle.prompt}</p>
        {puzzle.note === undefined ? null : <p className="st-note">Пояснение: {puzzle.note}</p>}
        {puzzle.accept === undefined ? null : <p className="st-note">Принимаем: {puzzle.accept}</p>}
        {(puzzle.doubt ?? []).map((each) => (
          <p key={each} className="st-doubt">
            Сомнение: {each}
          </p>
        ))}
        {puzzle.sources === undefined || puzzle.sources.length === 0 ? null : (
          <p className="st-note">
            Источники:{" "}
            {puzzle.sources.map((each, index) => (
              <a key={each} href={each} target="_blank" rel="noreferrer">
                [{index + 1}]{" "}
              </a>
            ))}
          </p>
        )}
      </header>
      <div className="st-scroll">
        <table className="st-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Задание</th>
              <th>Ответ</th>
              <th>Оценка</th>
              <th>Комментарий</th>
            </tr>
          </thead>
          <tbody>
            <ReviewRow store={store} rowKey={row("0")} no="—" task="весь пазл" answer="" />
            {puzzle.rows.map((each) => (
              <ReviewRow
                key={each.no}
                store={store}
                rowKey={row(each.no)}
                no={each.no}
                task={each.task}
                answer={each.answer}
                image={each.image}
                reveal={revealMode(puzzle)}
                focus={each.focus}
                steps={each.steps}
                note={each.note}
              />
            ))}
            {puzzle.reserve.map((each) => (
              <ReviewRow
                key={each.no}
                store={store}
                rowKey={row(each.no)}
                no={each.no}
                task={each.item}
                answer=""
                note={each.why}
                reserve
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * One line per question: text and note, kind, a mark and a comment for the whole question.
 *
 * @param props - Marks, the day the puzzles belong to, and the puzzles (questions).
 * @returns The table.
 */
function QuestionTable(props: {
  store: Store;
  day: number;
  puzzles: ReadonlyArray<ReviewPuzzle>;
}): ReactElement {
  const { store, day, puzzles } = props;
  return (
    <div className="st-scroll">
      <table className="st-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Вопрос</th>
            <th>Тип</th>
            <th>Оценка</th>
            <th>Комментарий</th>
          </tr>
        </thead>
        <tbody>
          {puzzles.map((puzzle, index) => (
            <ReviewRow
              key={puzzle.id}
              store={store}
              rowKey={{ day, item: "0", puzzle: puzzle.id }}
              no={String(index + 1)}
              task={puzzle.title}
              note={puzzle.prompt === "" ? undefined : puzzle.prompt}
              answer={puzzle.section}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Form fields of an own question; day "" = any day. */
interface Draft {
  day: string;
  kind: QuestionKind;
  note: string;
  text: string;
}
const EMPTY_DRAFT: Draft = { day: "", kind: "rare", note: "", text: "" };
const MAX_TEXT = 500;
const MAX_NOTE = 1000;

function draftOf(question: Readonly<OwnQuestion>): Draft {
  return {
    day: question.day === null ? "" : String(question.day),
    kind: question.kind,
    note: question.note,
    text: question.text,
  };
}

function dayOf(draft: Readonly<Draft>): number | null {
  const day = Math.trunc(Number(draft.day));
  return draft.day.trim() !== "" && Number.isFinite(day) && day >= 0 ? day : null;
}

function OwnLine(props: { question: Readonly<OwnQuestion>; actions: ReactElement }): ReactElement {
  const { question } = props;
  const day = question.day === null ? "любой день" : `день ${String(question.day)}`;
  return (
    <li className="st-own__item">
      <span>{question.text}</span>
      {question.note === "" ? null : <span className="st-note">{question.note}</span>}
      <span className="st-note">
        {KIND_LABEL[question.kind]} · {day}
      </span>
      <span className="st-own__actions">{props.actions}</span>
    </li>
  );
}

/**
 * The owner's own question ideas: a form to add or edit one, the list, and removed ones.
 *
 * @param props - Game id.
 * @returns The section.
 */
function OwnQuestions(props: { game: string }): ReactElement {
  const { game } = props;
  const [list, setList] = useState<Read<Array<OwnQuestion>> | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let live = true;
    void (async (): Promise<void> => {
      const read = await fetchOwnQuestions(game);
      if (live) {
        setList(read);
      }
    })();
    return (): void => {
      live = false;
    };
  }, [game]);

  const store = async (question: OwnQuestion, done: string): Promise<boolean> => {
    setStatus("Сохраняю…");
    const ok = await saveOwnQuestion(game, question);
    if (!ok) {
      setStatus("Не сохранилось: проверьте сеть или сократите текст.");
      return false;
    }
    setList((old) => {
      const rest = old?.kind === "ok" ? old.value.filter((each) => each.id !== question.id) : [];
      const value = [question, ...rest].toSorted((a, b) => b.id.localeCompare(a.id));
      return { kind: "ok", value };
    });
    setStatus(done);
    return true;
  };

  if (list === null) {
    return <Loader label="Загрузка" />;
  }
  if (list.kind === "error") {
    return <p className="pb-body">{ERROR_TEXT[list.error]}</p>;
  }
  const active = list.value.filter((each) => !each.removed);
  const removed = list.value.filter((each) => each.removed);
  const title = editing === null ? "Добавить свой вопрос" : "Изменить вопрос";

  return (
    <section className="st-day st-own" aria-labelledby="st-own-title">
      <h2 id="st-own-title" className="st-day__title">
        Свои вопросы ({active.length})
      </h2>
      <form
        className="st-own__form"
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.text.trim() === "") {
            setStatus("Нужен текст вопроса.");
            return;
          }
          const question: OwnQuestion = {
            day: dayOf(draft),
            id: editing ?? newOwnId(Date.now()),
            kind: draft.kind,
            note: draft.note,
            removed: false,
            text: draft.text,
          };
          void (async (): Promise<void> => {
            if (await store(question, editing === null ? "Вопрос добавлен." : "Вопрос изменён.")) {
              setDraft(EMPTY_DRAFT);
              setEditing(null);
            }
          })();
        }}
      >
        <h3 className="st-puzzle__title">{title}</h3>
        <label className="st-own__field">
          Вопрос
          <textarea
            className="st-comment"
            rows={2}
            required
            maxLength={MAX_TEXT}
            value={draft.text}
            placeholder="Назовите…"
            onChange={(event) => {
              setDraft({ ...draft, text: event.target.value });
            }}
          />
        </label>
        <label className="st-own__field">
          Пояснение (необязательно)
          <textarea
            className="st-comment"
            rows={1}
            maxLength={MAX_NOTE}
            value={draft.note}
            onChange={(event) => {
              setDraft({ ...draft, note: event.target.value });
            }}
          />
        </label>
        <div className="st-own__row">
          <label className="st-own__field">
            Тип
            <select
              value={draft.kind}
              onChange={(event) => {
                const kind = QUESTION_KINDS.find((each) => each === event.target.value);
                setDraft({ ...draft, kind: kind ?? "rare" });
              }}
            >
              {QUESTION_KINDS.map((each) => (
                <option key={each} value={each}>
                  {KIND_LABEL[each]}
                </option>
              ))}
            </select>
          </label>
          <label className="st-own__field">
            День
            <input
              className="st-own__day"
              type="number"
              min={0}
              inputMode="numeric"
              value={draft.day}
              placeholder="любой"
              onChange={(event) => {
                setDraft({ ...draft, day: event.target.value });
              }}
            />
          </label>
          <button type="submit" className="st-tab st-own__submit">
            {editing === null ? "Добавить" : "Сохранить"}
          </button>
          {editing === null ? null : (
            <button
              type="button"
              className="st-tab"
              onClick={() => {
                setEditing(null);
                setDraft(EMPTY_DRAFT);
                setStatus("");
              }}
            >
              Отмена
            </button>
          )}
        </div>
        <p className="st-note" aria-live="polite">
          {status}
        </p>
      </form>
      {active.length === 0 ? null : (
        <ul className="st-own__list">
          {active.map((each) => (
            <OwnLine
              key={each.id}
              question={each}
              actions={
                <>
                  <button
                    type="button"
                    className="st-tab"
                    onClick={() => {
                      setEditing(each.id);
                      setDraft(draftOf(each));
                      setStatus("");
                    }}
                  >
                    изменить
                  </button>
                  <button
                    type="button"
                    className="st-tab"
                    onClick={() => {
                      if (editing === each.id) {
                        setEditing(null);
                        setDraft(EMPTY_DRAFT);
                      }
                      void store({ ...each, removed: true }, "Вопрос убран в удалённые.");
                    }}
                  >
                    убрать
                  </button>
                </>
              }
            />
          ))}
        </ul>
      )}
      {removed.length === 0 ? null : (
        <details>
          <summary className="st-note">Удалённые ({removed.length})</summary>
          <ul className="st-own__list">
            {removed.map((each) => (
              <OwnLine
                key={each.id}
                question={each}
                actions={
                  <button
                    type="button"
                    className="st-tab"
                    onClick={() => {
                      void store({ ...each, removed: false }, "Вопрос возвращён.");
                    }}
                  >
                    вернуть
                  </button>
                }
              />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function GameLink(props: { game: string; day: number }): ReactElement | null {
  const route = STUDIO_GAMES.find((each) => each.id === props.game)?.route;
  if (route === undefined) {
    return null;
  }
  return (
    <Link className="st-note" to={route} search={{ day: props.day }}>
      в игре
    </Link>
  );
}

function DayTabs(props: {
  pack: ReviewPack;
  shown: number | undefined;
  onPick: (day: number) => void;
}): ReactElement | null {
  const { pack, shown, onPick } = props;
  const tabs = pack.days.map((each) => ({
    day: each.day,
    label: `${String(each.day)} · ${each.date.slice(0, 5)}`,
  }));
  if (pack.candidates.length > 0 || pack.supply.length > 0) {
    tabs.push({ day: CANDIDATE_DAY, label: "кандидаты и запас" });
  }
  if (tabs.length < 2) {
    return null;
  }
  return (
    <nav className="st-tabs" aria-label="Дни пакета">
      {tabs.map((each) => (
        <button
          key={each.day}
          type="button"
          className="st-tab"
          aria-current={each.day === shown ? "page" : undefined}
          onClick={() => {
            onPick(each.day);
          }}
        >
          {each.label}
        </button>
      ))}
    </nav>
  );
}

function PackView(props: {
  game: string;
  pack: ReviewPack;
  store: Store;
  day: number | undefined;
  onPickDay: (day: number) => void;
}): ReactElement {
  const { game, pack, store, onPickDay } = props;
  const { flagged, touched } = countMarks(store.marks);
  const saving = [...store.saves.values()].filter((each) => each === "saving").length;
  const failed = [...store.saves.values()].filter((each) => each === "error").length;
  const shown = pickDay(pack, props.day);
  const day = pack.days.find((each) => each.day === shown);
  const questions = QUESTION_GAMES.has(game);
  const puzzles = (
    at: number,
    list: ReadonlyArray<ReviewPuzzle>,
  ): ReactElement | Array<ReactElement> =>
    questions ? (
      <QuestionTable store={store} day={at} puzzles={list} />
    ) : (
      list.map((puzzle) => <PuzzleBlock key={puzzle.id} store={store} day={at} puzzle={puzzle} />)
    );
  return (
    <>
      <p className="st-status" aria-live="polite">
        Отмечено {questions ? "вопросов" : "строк"}: {touched}, из них с правкой: {flagged}.
        {saving > 0 ? ` Сохраняю ${String(saving)}…` : ""}
        {failed > 0 ? ` Не сохранилось: ${String(failed)}, проверьте сеть и повторите.` : ""}
      </p>
      <p className="st-note">
        Оценки:{" "}
        {(questions ? ROW_MARKS : MARKS).map((each) => `${each} ${MARK_LABEL[each]}`).join("; ")}.
        Повторное нажатие снимает оценку; комментарий сохраняется сам.
      </p>
      <DayTabs pack={pack} shown={shown} onPick={onPickDay} />
      {day === undefined ? null : (
        <section key={day.day} className="st-day">
          <h2 className="st-day__title">
            День {day.day}, {day.date} <GameLink game={game} day={day.day} />
          </h2>
          {puzzles(day.day, day.puzzles)}
        </section>
      )}
      {shown === CANDIDATE_DAY && pack.candidates.length > 0 ? (
        <section className="st-day">
          <h2 className="st-day__title">Кандидаты (не в расписании)</h2>
          {puzzles(CANDIDATE_DAY, pack.candidates)}
        </section>
      ) : null}
      {shown === CANDIDATE_DAY && pack.supply.length > 0 ? (
        <section className="st-day">
          <h2 className="st-day__title">Запас</h2>
          {pack.supply.map((each) => (
            <p key={each} className="st-supply">
              {each}
            </p>
          ))}
        </section>
      ) : null}
    </>
  );
}

type Loaded =
  | { kind: "loading" }
  | { kind: "error"; error: ReadError }
  | { kind: "empty" }
  | { kind: "ok"; ids: Array<string>; pack: ReviewPack };

/**
 * Owner's review table of one game's content pack: a mark and a comment per row, saved to the
 * accounts API as they are made.
 *
 * @param props - Game id and, optionally, the pack to open (else the newest) and its day (else the first).
 * @returns The page.
 */
export function StudioReview(props: {
  game: string;
  packId: string | undefined;
  day: number | undefined;
  onPickPack: (id: string) => void;
  onPickDay: (pack: string, day: number) => void;
}): ReactElement {
  const { game, packId, day, onPickPack, onPickDay } = props;
  const account = useAccount();
  const admin = account.user?.admin === true;
  const [loaded, setLoaded] = useState<Loaded>({ kind: "loading" });
  const [marks, setMarks] = useState<ReadonlyMap<string, ReviewMark>>(new Map());
  const [saves, setSaves] = useState<ReadonlyMap<string, SaveState>>(new Map());

  useEffect(() => {
    let live = true;
    const stop = (): void => {
      live = false;
    };
    if (!admin) {
      return stop;
    }
    void (async (): Promise<void> => {
      setLoaded({ kind: "loading" });
      const ids = await fetchPacks(game);
      if (ids.kind === "error") {
        if (live) {
          setLoaded(ids);
        }
        return;
      }
      const id = packId ?? ids.value[0];
      if (id === undefined) {
        if (live) {
          setLoaded({ kind: "empty" });
        }
        return;
      }
      const [pack, stored] = await Promise.all([fetchPack(id), fetchMarks(id)]);
      if (!live) {
        return;
      }
      if (pack.kind === "error") {
        setLoaded(pack);
        return;
      }
      if (stored.kind === "error") {
        setLoaded(stored);
        return;
      }
      setMarks(stored.value);
      setSaves(new Map());
      setLoaded({ ids: ids.value, kind: "ok", pack: pack.value });
    })();
    return stop;
  }, [admin, game, packId]);

  const pack = loaded.kind === "ok" ? loaded.pack.id : null;
  const save = useCallback(
    (key: RowKey, value: ReviewMark): void => {
      if (pack === null) {
        return;
      }
      const id = markKey(key.day, key.puzzle, key.item);
      setMarks((old) => new Map(old).set(id, value));
      setSaves((old) => new Map(old).set(id, "saving"));
      void (async (): Promise<void> => {
        const ok = await saveMark(pack, key.day, key.puzzle, key.item, value);
        setSaves((old) => new Map(old).set(id, ok ? "saved" : "error"));
      })();
    },
    [pack],
  );

  let body: ReactElement = <Loader label="Загрузка" />;
  if (account.available !== null && account.user === null) {
    body = <p className="pb-body">{ERROR_TEXT["signed-out"]}</p>;
  } else if (account.user !== null && !admin) {
    body = <p className="pb-body">{ERROR_TEXT.forbidden}</p>;
  } else if (loaded.kind === "error") {
    body = <p className="pb-body">{ERROR_TEXT[loaded.error]}</p>;
  } else if (loaded.kind === "empty") {
    body = (
      <p className="pb-body">
        Пакетов на ревью пока нет: соберите их скриптом review_pack.py --upload.
      </p>
    );
  } else if (loaded.kind === "ok") {
    body = (
      <>
        {loaded.ids.length > 1 ? (
          <label className="st-pick">
            Пакет:{" "}
            <select
              value={loaded.pack.id}
              onChange={(event) => {
                onPickPack(event.target.value);
              }}
            >
              {loaded.ids.map((each) => (
                <option key={each} value={each}>
                  {each}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="st-note">Пакет {loaded.pack.id}</p>
        )}
        <PackView
          game={game}
          pack={loaded.pack}
          store={{ marks, save, saves }}
          day={day}
          onPickDay={(next) => {
            onPickDay(loaded.pack.id, next);
          }}
        />
      </>
    );
  }

  return (
    <div className="pb-root" lang="ru">
      <div className="st-page">
        <header className="st-head">
          <Link className="kr-link" to="/">
            ← Все игры
          </Link>
          <h1 className="pb-title">
            Ревью: {STUDIO_GAMES.find((each) => each.id === game)?.name ?? game}
          </h1>
          <nav className="st-tabs" aria-label="Игры">
            {STUDIO_GAMES.map((each) => (
              <Link
                key={each.id}
                className="st-tab"
                to="/studio/$game"
                params={{ game: each.id }}
                aria-current={each.id === game ? "page" : undefined}
              >
                {each.name}
              </Link>
            ))}
          </nav>
        </header>
        <main id="main" className="st-main" tabIndex={-1}>
          {body}
          {admin &&
          QUESTION_GAMES.has(game) &&
          (loaded.kind === "ok" || loaded.kind === "empty") ? (
            <OwnQuestions key={game} game={game} />
          ) : null}
        </main>
      </div>
    </div>
  );
}
