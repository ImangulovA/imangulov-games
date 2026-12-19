import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { cx } from "@/design-system/reading-room/cx";
import {
  kakuroConflicts,
  kakuroKey,
  kakuroLessonEnter,
  kakuroLessonStart,
} from "@/lib/games/kakuro";
import { mascotPose } from "@/lib/games/mascot-store";
import type { KakuroTask } from "@/lib/tutorial";

import { DigitPad, KakuroGrid, keyIsElsewhere } from "./KakuroGrid";
import type { KakuroWords } from "./words";

interface Message {
  text: string;
  tone: "" | "ok" | "err";
}

/**
 * One step of the Kakuro lesson, as in the sandbox: a cell is highlighted, the player enters its digit from the pad or
 * the keyboard, a wrong digit flashes the cell, the right one is explained and the next cell lights up. A trial is
 * drawn apart and wiped by the target that ends it.
 *
 * @param props - The step, the words and what to do when the step is done.
 * @param props.task - The step.
 * @param props.words - Words of the game.
 * @param props.onSolved - Called once every target is filled.
 * @returns The step's board.
 */
export function KakuroLesson(props: {
  task: KakuroTask;
  words: KakuroWords;
  onSolved: () => void;
}): ReactElement {
  const { task, words, onSolved } = props;
  const [lesson, setLesson] = useState(() => kakuroLessonStart(task));
  const [message, setMessage] = useState<Message>(() => ({
    text: task.targets[0]?.ask ?? words.ask,
    tone: "",
  }));
  const [flash, setFlash] = useState<{ key: string; count: number } | null>(null);
  const target = task.targets[lesson.done] ?? null;

  const digit = (value: number): void => {
    const { outcome, state, target: aim } = kakuroLessonEnter(task, lesson, value);
    if (outcome === "done" || aim === null) {
      return;
    }
    if (outcome === "wrong") {
      setFlash({ count: (flash?.count ?? 0) + 1, key: kakuroKey(aim.r, aim.c) });
      setMessage({ text: aim.ask ?? words.wrongDigit, tone: "err" });
      mascotPose("bad");
      return;
    }
    setLesson(state);
    const next = task.targets[state.done];
    const lead = aim.clash === true || aim.ask !== undefined ? "" : `${words.correct} `;
    const ask = next?.ask === undefined ? "" : ` ${next.ask}`;
    const done = next === undefined ? ` ${words.stepDone}` : "";
    setMessage({ text: `${lead}${aim.why}${ask}${done}`, tone: aim.clash === true ? "err" : "ok" });
    mascotPose(aim.clash === true ? "bad" : "good");
    if (next === undefined) {
      onSolved();
    }
  };

  const onKey = useRef<((event: KeyboardEvent) => void) | null>(null);
  onKey.current = (event: KeyboardEvent): void => {
    if (!keyIsElsewhere(event) && /^[1-9]$/u.test(event.key)) {
      digit(Number(event.key));
    }
  };
  useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      onKey.current?.(event);
    };
    window.addEventListener("keydown", listen);
    return () => {
      window.removeEventListener("keydown", listen);
    };
  }, []);

  const spot = target === null ? null : ([target.r, target.c] as const);
  return (
    <div className="kr-kakuro-lesson">
      <KakuroGrid
        cells={task.cells}
        vals={lesson.vals}
        marks={lesson.marks}
        selected={spot}
        target={spot}
        bad={kakuroConflicts(task.cells, lesson.vals)}
        given={new Set(task.givens.map(([row, col]) => kakuroKey(row, col)))}
        probe={new Set(lesson.probe)}
        flash={flash}
        locked
        words={words}
      />
      <div className="kr-kakuro-lesson__side">
        <p
          className={cx(
            "pb-body",
            message.tone === "ok" && "kr-kakuro-lesson__msg--ok",
            message.tone === "err" && "kr-kakuro-lesson__msg--err",
          )}
          role="status"
        >
          {message.text}
        </p>
        {target === null ? null : (
          <DigitPad
            words={words}
            onDigit={digit}
            extra={
              <button
                type="button"
                className="kr-pad__key"
                aria-label={words.hint}
                title={words.hint}
                onClick={() => {
                  setMessage({ text: `${words.hintSay} ${target.why}`, tone: "" });
                }}
              >
                ?
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}
