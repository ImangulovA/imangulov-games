import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactElement, ReactNode, SubmitEvent } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { LetterTile } from "@/design-system/reading-room/LetterTile";
import { mascotHush, mascotPose } from "@/lib/games/mascot-store";
import { RailPiece } from "@/components/games/boards/Rail";
import type { RailSide } from "@/components/games/boards/Rail";
import { StarGrid } from "@/components/games/boards/StarGrid";
import { checkStars, cycledMark, dottedMark, markAt, withMark } from "@/lib/games/star-battle";
import type { StarMark } from "@/lib/games/star-battle";
import { cellKey } from "@/lib/games/train-tracks";
import {
  answerText,
  cellClues,
  checkTask,
  MISSES_BEFORE_ANSWER,
  railDrag,
  railDragAdds,
  railSides,
  starsAnswer,
} from "@/lib/tutorial";
import type { CellsTask, Lesson, StarsTask, Step, TaskInput, TilesTask } from "@/lib/tutorial";

const FORM_ID = "tutorial-form";
const PERCENT = 100;

/** Words of the interactive «Как играть». */
export interface TutorialWords {
  /** Title of the lesson, for screen readers. */
  title: string;
  /** Progress line; `{n}` and `{total}` are replaced. */
  stepOf: string;
  /** Button that checks the answer. */
  check: string;
  /** Button to the next step. */
  next: string;
  /** Button that ends the lesson and starts the game. */
  play: string;
  /** Button that skips the lesson. */
  skip: string;
  /** Short verdict under a right answer. */
  right: string;
  /** Short verdict under a wrong answer. */
  wrong: string;
  /** Said before the answer when the lesson gives it away. */
  shown: string;
  /** Name of a board cell; `{row}` and `{col}` are replaced. */
  cell: string;
  /** Name of the row of chosen letters. */
  word: string;
  /** Name of the row of letters to choose from. */
  bank: string;
  /** Name of the list of given facts. */
  given: string;
  /** Said when a fixed cell of a rail board is tapped: how rails are laid. */
  drag: string;
  /** Names of the marks of a Star Battle board. */
  starMarks: Readonly<Record<StarMark, string>>;
}

/** Russian words of the lesson. */
export const RU_TUTORIAL: TutorialWords = {
  bank: "Буквы",
  cell: "Ряд {row}, столбец {col}",
  check: "Проверить",
  drag: "Рельсы прокладываются движением от клетки к соседней клетке.",
  given: "Дано",
  next: "Дальше",
  play: "Играть",
  right: "Верно",
  shown: "Верный ответ:",
  skip: "Пропустить обучение",
  starMarks: { dot: "точка", empty: "пусто", star: "звезда" },
  stepOf: "Шаг {n} из {total}",
  title: "Как играть",
  wrong: "Неверно",
  word: "Ваше слово",
};

/** English words of the lesson. */
export const EN_TUTORIAL: TutorialWords = {
  bank: "Letters",
  cell: "Row {row}, column {col}",
  check: "Check",
  drag: "Rails are laid by dragging from a cell to the next one.",
  given: "Given",
  next: "Next",
  play: "Play",
  right: "Right",
  shown: "The answer:",
  skip: "Skip the tutorial",
  starMarks: { dot: "dot", empty: "empty", star: "star" },
  stepOf: "Step {n} of {total}",
  title: "How to play",
  wrong: "Wrong",
  word: "Your word",
};

interface Play {
  /** Index of the step. */
  index: number;
  /** Picked option, or null. */
  picked: number | null;
  /** Typed text. */
  text: string;
  /** Marked cells of the board. */
  on: ReadonlyArray<number>;
  /** Chosen letters, as indexes into the bank. */
  order: ReadonlyArray<number>;
  /** Marks of a Star Battle board. */
  marks: ReadonlyArray<string>;
  /** Whether the step is done. */
  solved: boolean;
  /** Whether the last try was right; null before any try. */
  ok: boolean | null;
  /** The mascot's last reply, announced to screen readers. */
  note: string;
  /** Short verdict shown under the task. */
  verdict: string;
  /** Wrong tries so far. */
  misses: number;
}

function fresh(index: number, step: Step | undefined): Play {
  return {
    index,
    misses: 0,
    note: "",
    verdict: "",
    ok: null,
    marks: step?.task.kind === "stars" ? step.task.pre : [],
    on: step?.task.kind === "cells" ? step.task.fixed : [],
    order: [],
    picked: null,
    solved: false,
    text: "",
  };
}

/**
 * Finds the sides a lesson's track piece is drawn through; a lone piece still shows a short straight
 * track, so a marked cell never looks empty.
 *
 * @param task - The board.
 * @param on - Marked cells.
 * @param cell - The cell.
 * @returns Two or more sides.
 */
function railEnds(
  task: Readonly<CellsTask>,
  on: ReadonlyArray<number>,
  cell: number,
): Array<RailSide> {
  const sides = railSides(task, on, cell);
  if (sides.length === 0) {
    return ["W", "E"];
  }
  if (sides.length === 1) {
    const opposite: Record<RailSide, RailSide> = { E: "W", N: "S", S: "N", W: "E" };
    const [only] = sides;
    return only === undefined ? sides : [only, opposite[only]];
  }
  return sides;
}

interface RailStroke {
  /** Cell the pointer was last over. */
  last: number;
  /** Whether the stroke lays (true) or erases (false); null until the first move. */
  add: boolean | null;
}

function cellUnder(event: PointerEvent<HTMLDivElement>): number | null {
  const element =
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-cell]") ??
    null;
  return element === null ? null : Number(element.dataset["cell"]);
}

function Board(props: {
  task: CellsTask;
  on: ReadonlyArray<number>;
  locked: boolean;
  words: TutorialWords;
  onToggle: (cell: number) => void;
  onDraw: (update: (on: ReadonlyArray<number>) => ReadonlyArray<number>) => void;
}): ReactElement {
  const { task, on, locked, words, onToggle, onDraw } = props;
  const stroke = useRef<RailStroke | null>(null);
  // A drag ends with a click on the cell it started from; that click must not toggle the cell.
  const dragged = useRef(false);
  const clues = cellClues(task);
  const rows = Array.from({ length: task.rows }, (_, row) => row);
  const cols = Array.from({ length: task.cols }, (_, col) => col);
  const rails = task.rails === true;

  const down = (event: PointerEvent<HTMLDivElement>): void => {
    const cell = cellUnder(event);
    dragged.current = false;
    stroke.current = !rails || locked || cell === null ? null : { add: null, last: cell };
  };

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const active = stroke.current;
    const cell = cellUnder(event);
    if (active === null || cell === null || cell === active.last) {
      return;
    }
    const add = active.add ?? railDragAdds(task, on, cell);
    onDraw((current) => railDrag(task, current, [active.last, cell, add]));
    dragged.current = true;
    stroke.current = { add, last: cell };
  };

  const end = (): void => {
    stroke.current = null;
  };

  return (
    <div
      className="kr-tut__board"
      style={cssVars({ "--kr-tut-cols": task.cols })}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {clues.cols.map((clue, col) => (
        <span key={`c${String(col)}`} className="kr-tut__clue" aria-hidden="true">
          {clue}
        </span>
      ))}
      <span />
      {rows.map((row) => (
        <div key={row} className="kr-tut__row">
          {cols.map((col) => {
            const cell = row * task.cols + col;
            return (
              <button
                key={cell}
                type="button"
                className={cx("kr-tut__cell", rails && "kr-tut__cell--rail")}
                data-cell={cell}
                aria-pressed={on.includes(cell)}
                aria-label={words.cell
                  .replace("{row}", String(row + 1))
                  .replace("{col}", String(col + 1))}
                aria-disabled={task.fixed.includes(cell)}
                disabled={locked}
                onClick={() => {
                  if (dragged.current) {
                    dragged.current = false;
                    return;
                  }
                  onToggle(cell);
                }}
              >
                {rails && on.includes(cell) ? (
                  <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <RailPiece
                      sides={railEnds(task, on, cell)}
                      given={task.fixed.includes(cell)}
                      fork={false}
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
          <span className="kr-tut__clue" aria-hidden="true">
            {clues.rows[row]}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * A Star Battle board of the lesson: the game's board and input; the asked cells stay highlighted until marked, as
 * in the prototype's onboarding.
 *
 * @param props - The step and its marks.
 * @param props.task - The step.
 * @param props.marks - Current marks.
 * @param props.locked - Whether the step is over.
 * @param props.words - Words of the lesson.
 * @param props.onMarks - Called with the new marks.
 * @returns The board.
 */
function StarsBoard(props: {
  task: StarsTask;
  marks: ReadonlyArray<string>;
  locked: boolean;
  words: TutorialWords;
  onMarks: (marks: ReadonlyArray<string>) => void;
}): ReactElement {
  const { task, marks, locked, words, onMarks } = props;
  const targets = new Set(
    locked
      ? []
      : task.targets
          .filter((target) => markAt(marks, target.row, target.col) !== target.mark)
          .map((target) => cellKey(target.row, target.col)),
  );
  return (
    <StarGrid
      regions={task.regions}
      marks={marks}
      bad={checkStars(task, marks).bad}
      targets={targets}
      locked={locked}
      label={words.title}
      cellLabel={(row, col, mark) =>
        `${words.cell.replace("{row}", String(row)).replace("{col}", String(col))}: ${words.starMarks[mark]}`
      }
      onInput={(row, col, kind) => {
        const mark = markAt(marks, row, col);
        onMarks(withMark(marks, [row, col], kind === "cycle" ? cycledMark(mark) : dottedMark(mark)));
      }}
    />
  );
}

function Tiles(props: {
  task: TilesTask;
  order: ReadonlyArray<number>;
  locked: boolean;
  words: TutorialWords;
  onPick: (index: number) => void;
  onDrop: (position: number) => void;
}): ReactElement {
  const { task, order, locked, words, onPick, onDrop } = props;
  return (
    <div className="kr-stack">
      <div className="kr-tut__tiles" role="group" aria-label={words.word}>
        {task.letters.map((_, position) => {
          const letter = task.letters[order[position] ?? -1] ?? "";
          return (
            <LetterTile
              key={`slot-${String(position)}`}
              letter={letter}
              label={letter === "" ? "—" : letter}
              state={letter === "" ? "empty" : "active"}
              disabled={locked || letter === ""}
              onClick={() => {
                onDrop(position);
              }}
            />
          );
        })}
      </div>
      <div className="kr-tut__tiles" role="group" aria-label={words.bank}>
        {task.letters.map((letter, index) => (
          <LetterTile
            key={`${letter}-${String(index)}`}
            letter={letter}
            label={letter}
            state={order.includes(index) ? "used" : "filled"}
            disabled={locked || order.includes(index)}
            onClick={() => {
              onPick(index);
            }}
          />
        ))}
      </div>
    </div>
  );
}

export interface TutorialArgs {
  /** The lesson, or null when the game has none. */
  lesson: Lesson | null;
  /** Words of the lesson. */
  words: TutorialWords;
  /** Whether the lesson is on screen. */
  active: boolean;
  /** Called when the lesson is finished or skipped. */
  onDone: () => void;
}

export interface TutorialView {
  /** The step, for the game panel. */
  body: ReactNode;
  /** Sticky actions of the step. */
  footer: ReactNode;
  /** Text for screen readers when the answer is judged. */
  status: string;
  /** Name of the step, so focus moves to the panel when it changes. */
  phase: string;
}

/**
 * The interactive «Как играть»: one rule at a time, tried at once; the mascot only changes its pose.
 *
 * @param args - The lesson and what to do when it ends.
 * @returns The current step, its actions and its announcement.
 */
export function useTutorial(args: TutorialArgs): TutorialView {
  const { lesson, words, active, onDone } = args;
  const steps = lesson?.steps ?? [];
  const [play, setPlay] = useState<Play>(() => fresh(0, steps[0]));
  const step = steps[play.index];

  useEffect(() => {
    if (active) {
      mascotHush();
    }
  }, [active, play.index]);

  const finish = (): void => {
    mascotHush();
    setPlay(fresh(0, steps[0]));
    onDone();
  };

  if (step === undefined) {
    return { body: null, footer: null, phase: "intro", status: "" };
  }
  const { task } = step;
  const last = play.index === steps.length - 1;

  const settle = (input: TaskInput, next: Partial<Play>): void => {
    if (checkTask(task, input)) {
      let note = step.good;
      if (task.kind === "choice" && input.kind === "choice") {
        note = task.replies?.[input.picked] ?? step.good;
      }
      setPlay({ ...play, ...next, note, ok: true, solved: true, verdict: words.right });
      mascotPose("good");
      return;
    }
    const misses = play.misses + 1;
    if (misses >= MISSES_BEFORE_ANSWER) {
      const answer = answerText(task);
      const note = answer === "" ? step.good : `${words.shown} ${answer}. ${step.good}`;
      setPlay({
        ...play,
        ...next,
        misses,
        note,
        marks: task.kind === "stars" ? starsAnswer(task) : play.marks,
        ok: false,
        on: task.kind === "cells" ? task.target : play.on,
        solved: true,
        verdict: answer === "" ? words.shown : `${words.shown} ${answer}`,
      });
      return;
    }
    setPlay({ ...play, ...next, misses, note: step.bad, ok: false, verdict: words.wrong });
    mascotPose("bad");
  };

  const submit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (task.kind === "type" && play.text.trim() !== "") {
      settle({ kind: "type", text: play.text }, {});
    } else if (task.kind === "cells") {
      settle({ kind: "cells", on: play.on }, {});
    } else if (task.kind === "stars") {
      settle({ kind: "stars", marks: play.marks }, {});
    }
  };

  let control: ReactNode = null;
  switch (task.kind) {
    case "choice": {
      control = (
        <div className="kr-tut__options">
          {task.options.map((option, index) => (
            <button
              key={option}
              type="button"
              className={cx(
                "pb-chip kr-option",
                play.solved && play.picked === index && play.ok === true && "kr-option--ok",
              )}
              aria-pressed={play.picked === index}
              disabled={play.solved}
              onClick={() => {
                settle({ kind: "choice", picked: index }, { picked: index });
              }}
            >
              {option}
            </button>
          ))}
        </div>
      );
      break;
    }
    case "type": {
      control = (
        <form id={FORM_ID} className="kr-field" onSubmit={submit} noValidate>
          <label className="pb-caption" htmlFor="tutorial-answer">
            {task.label}
          </label>
          <input
            id="tutorial-answer"
            className="kr-input"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={play.text}
            readOnly={play.solved}
            onChange={(event) => {
              setPlay({ ...play, text: event.target.value });
            }}
          />
        </form>
      );
      break;
    }
    case "cells": {
      control = (
        <form id={FORM_ID} onSubmit={submit}>
          <Board
            task={task}
            on={play.on}
            locked={play.solved}
            words={words}
            onDraw={(update) => {
              setPlay((current) => ({ ...current, on: update(current.on) }));
            }}
            onToggle={(cell) => {
              if (task.fixed.includes(cell)) {
                setPlay({ ...play, note: task.rails === true ? words.drag : play.note });
                return;
              }
              const on = play.on.includes(cell)
                ? play.on.filter((each) => each !== cell)
                : [...play.on, cell];
              setPlay({ ...play, on });
            }}
          />
        </form>
      );
      break;
    }
    case "stars": {
      control = (
        <form id={FORM_ID} className="kr-stack kr-star-lesson" onSubmit={submit}>
          <StarsBoard
            task={task}
            marks={play.marks}
            locked={play.solved}
            words={words}
            onMarks={(marks) => {
              if (checkTask(task, { kind: "stars", marks })) {
                settle({ kind: "stars", marks }, { marks });
              } else {
                setPlay({ ...play, marks });
              }
            }}
          />
          <p className="pb-caption pb-muted">{task.note}</p>
        </form>
      );
      break;
    }
    case "tiles": {
      control = (
        <Tiles
          task={task}
          order={play.order}
          locked={play.solved}
          words={words}
          onDrop={(position) => {
            setPlay({ ...play, order: play.order.filter((_, each) => each !== position) });
          }}
          onPick={(index) => {
            const order = [...play.order, index];
            if (order.length < task.letters.length) {
              setPlay({ ...play, order });
              return;
            }
            const word = order.map((each) => task.letters[each] ?? "").join("");
            const right = checkTask(task, { kind: "tiles", word });
            settle({ kind: "tiles", word }, { order: right ? order : [] });
          }}
        />
      );
      break;
    }
  }

  const count = words.stepOf
    .replace("{n}", String(play.index + 1))
    .replace("{total}", String(steps.length));
  const done = play.index + (play.solved ? 1 : 0);

  const body = (
    <>
      <h2 className="sr-only">{words.title}</h2>
      <div className="kr-progress">
        <p className="pb-caption pb-muted">{count}</p>
        <div className="kr-tut__bar" aria-hidden="true">
          <span
            style={cssVars({ "--kr-tut-done": `${String((done / steps.length) * PERCENT)}%` })}
          />
        </div>
      </div>
      {step.say === "" ? null : <p className="pb-body pb-muted">{step.say}</p>}
      <p className="pb-question">{step.prompt}</p>
      {step.show === undefined ? null : (
        <ul className="kr-cats__list" aria-label={words.given}>
          {step.show.map((line) => (
            <li key={line} className="kr-cats__item">
              {line}
            </li>
          ))}
        </ul>
      )}
      {control}
      {play.verdict === "" ? null : (
        <p
          className={cx(
            "pb-status pb-status--md kr-tut__note",
            play.ok === true ? "pb-status--ok" : "pb-status--bad",
          )}
        >
          <span className="pb-status__dot" aria-hidden="true" />
          {play.verdict}
        </p>
      )}
      {play.note === "" ? null : <p className="pb-body">{play.note}</p>}
    </>
  );

  let action: ReactNode = null;
  if (play.solved) {
    action = (
      <Button
        fullWidth
        className="kr-bubbles"
        onClick={() => {
          if (last) {
            finish();
          } else {
            setPlay(fresh(play.index + 1, steps[play.index + 1]));
          }
        }}
      >
        {last ? words.play : words.next}
      </Button>
    );
  } else if (task.kind === "type" || task.kind === "cells" || task.kind === "stars") {
    action = (
      <Button type="submit" form={FORM_ID} fullWidth>
        {words.check}
      </Button>
    );
  }

  const footer = (
    <div className="kr-actions">
      {action}
      {play.solved && last ? null : (
        <Button variant="ghost" onClick={finish}>
          {words.skip}
        </Button>
      )}
    </div>
  );

  return { body, footer, phase: `intro-${String(play.index)}`, status: play.note };
}
