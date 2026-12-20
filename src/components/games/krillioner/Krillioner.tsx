import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { Button } from "@/design-system/reading-room/Button";
import { IconBack } from "@/design-system/reading-room/Icons";
import { gameDayQuery } from "@/lib/games/day-data";
import {
  COMMON_START,
  formatRub,
  isFinished,
  isRevealed,
  KRILLIONER_DAY,
  KRILLIONER_ID,
  KRILLIONER_NAME,
  krillionerDaySchema,
  MODE_NAMES,
  MODES,
  poseAfter,
  PROMPT_SECONDS,
  resumeClock,
  routeOf,
  startMode,
} from "@/lib/games/krillioner";
import type { KrillionerDay, Mode, ModeState, Pose } from "@/lib/games/krillioner";

import { Finish } from "./Finish";
import { loadModeState, markSolved, saveModeState } from "./net";
import { Play } from "./Play";
import { Stage } from "./Stage";
import type { Beat } from "./Stage";

const NBSP = "\u00A0";
/** From this stretch on (the street outside the TV centre, 1 000 000 ₽) the shrimp ends the day happy. */
const FAR = 5;
/** Which screen is up. */
type View = "start" | "finish" | Mode;

type States = Record<Mode, ModeState | null>;

/** Where the chair stands on the road, how the shrimp looks, and whose ladder is up. */
interface SceneAt {
  /** Stretches from the host's desk. */
  route: number;
  rest: Pose;
  /** Mode whose ladder to show, or null. */
  ladder: Mode | null;
}

const ABOUT: Readonly<Record<Mode, string>> = {
  common: `В банке ${formatRub(COMMON_START, NBSP)}. Самый частый ответ ничего не стоит; чем ответ реже, тем больше потеря.`,
  rare: `Чем реже ответ, тем больше денег: от 100${NBSP}₽ до 1${NBSP}000${NBSP}000${NBSP}₽ за задание. Одна подсказка на день.`,
};

/**
 * Where the chair stands and how the shrimp looks on the current screen: at the desk on the start screen, where the
 * mode's money has taken it during play, at the furthest place reached on the results.
 *
 * @param view - The screen.
 * @param states - States of both modes.
 * @param played - Finished modes.
 * @returns Place, pose and ladder of the scene.
 */
function sceneOf(
  view: View,
  states: Readonly<States> | null,
  played: ReadonlyArray<Mode>,
): SceneAt {
  if (view === "start" || states === null) {
    return { ladder: null, rest: "think", route: 0 };
  }
  if (view === "finish") {
    const route = Math.max(0, ...played.map((mode) => routeOf(mode, states[mode]?.answers ?? [])));
    let rest: Pose = "meh";
    if (route <= 0) {
      rest = "shock";
    } else if (route >= FAR) {
      rest = "joy";
    }
    return { ladder: null, rest, route };
  }
  const state = states[view];
  if (state === null) {
    return { ladder: view, rest: "think", route: 0 };
  }
  const done = isRevealed(state) ? state.answers[state.qi] : undefined;
  return {
    ladder: view,
    rest: done === undefined ? "think" : poseAfter(done.step),
    route: routeOf(view, state.answers),
  };
}

/**
 * Finished modes, rare first.
 *
 * @param day - The day.
 * @param states - States of both modes.
 * @returns The modes.
 */
function playedOf(day: Readonly<KrillionerDay>, states: Readonly<States>): Array<Mode> {
  return MODES.filter((mode) => {
    const state = states[mode];
    return state !== null && isFinished(state, day[mode]);
  });
}

/**
 * The screen to open with: a mode left in the middle (its clock kept running), else the results, else the start.
 *
 * @param day - The day.
 * @param states - States of both modes.
 * @returns The screen.
 */
function firstView(day: Readonly<KrillionerDay>, states: Readonly<States>): View {
  const open = MODES.find((mode) => {
    const state = states[mode];
    return state !== null && !isFinished(state, day[mode]);
  });
  if (open !== undefined) {
    return open;
  }
  return playedOf(day, states).length > 0 ? "finish" : "start";
}

/**
 * The start screen: three rules and the two modes.
 *
 * @param props - The day's states and what to do on a choice.
 * @param props.day - The day.
 * @param props.states - States of both modes.
 * @param props.onPlay - Opens a mode.
 * @param props.onResults - Opens the results.
 * @returns The screen.
 */
function Start(props: {
  day: Readonly<KrillionerDay>;
  states: Readonly<States>;
  onPlay: (mode: Mode) => void;
  onResults: () => void;
}): ReactElement {
  const { day, states, onPlay, onResults } = props;
  return (
    <div className="kr-stack">
      <ul className="pb-body kr-krill-rules">
        <li>{`${String(day.rare.length)} заданий, на каждое ${String(PROMPT_SECONDS)} секунд.`}</li>
        <li>Ответов можно вводить сколько угодно: засчитывается первый принятый.</li>
        <li>Каждый режим играется один раз; результат хранится в этом браузере.</li>
      </ul>
      {MODES.map((mode) => {
        const state = states[mode];
        const done = state !== null && isFinished(state, day[mode]);
        return (
          <section key={mode} className="kr-krill-mode" aria-labelledby={`krillioner-mode-${mode}`}>
            <h2 id={`krillioner-mode-${mode}`} className="kr-card__title">
              {MODE_NAMES[mode]}
            </h2>
            <p className="pb-body">{ABOUT[mode]}</p>
            <div className="kr-row">
              <Button
                variant={done ? "secondary" : "primary"}
                className={done ? "kr-solid" : undefined}
                onClick={() => {
                  if (done) {
                    onResults();
                  } else {
                    onPlay(mode);
                  }
                }}
              >
                {done ? "Итоги" : "Играть"}
              </Button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * «Кто хочет стать криллионером?» in the purgatory: day 1 in two modes, a judge for answers outside the list, the
 * share text and picture at the end.
 *
 * @returns The game page.
 */
export function Krillioner(): ReactElement {
  const query = useQuery(gameDayQuery(KRILLIONER_ID, KRILLIONER_DAY, krillionerDaySchema));
  const day = query.data;
  const [states, setStates] = useState<States | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [beat, setBeat] = useState<Beat | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const now = Date.now();
    const load = (mode: Mode): ModeState | null => {
      const saved = loadModeState(mode);
      return saved === null ? null : resumeClock(saved, now);
    };
    setStates({ common: load("common"), rare: load("rare") });
  }, []);

  useEffect(() => {
    if (day !== undefined && states !== null && view === null) {
      setView(firstView(day, states));
    }
  }, [day, states, view]);

  const show = (next: View): void => {
    setView(next);
    window.scrollTo({ top: 0 });
    panel.current?.focus({ preventScroll: true });
  };

  const change = (mode: Mode, next: ModeState): void => {
    saveModeState(mode, next);
    const before = states?.[mode]?.answers ?? [];
    const done = next.answers.at(-1);
    if (done !== undefined && next.answers.length === before.length + 1) {
      setBeat({
        from: routeOf(mode, before),
        id: `${mode}-${String(next.answers.length)}`,
        step: done.step,
        to: routeOf(mode, next.answers),
      });
    }
    setStates((previous) => (previous === null ? previous : { ...previous, [mode]: next }));
    if (day !== undefined && isFinished(next, day[mode])) {
      markSolved(mode);
      show("finish");
    }
  };

  const play = (mode: Mode): void => {
    const saved = states?.[mode] ?? null;
    if (saved === null) {
      change(mode, startMode(Date.now()));
    }
    show(mode);
  };

  const modeState = view === "rare" || view === "common" ? (states?.[view] ?? null) : null;
  const played = day === undefined || states === null ? [] : playedOf(day, states);
  const scene = sceneOf(view ?? "start", states, played);
  let subtitle = `День ${String(KRILLIONER_DAY)}`;
  if (view === "rare" || view === "common") {
    subtitle = `${subtitle} · ${MODE_NAMES[view]}`;
  } else if (view === "finish") {
    subtitle = `${subtitle} · Итоги`;
  }

  let body: ReactNode = <Loader label="Загружаем задания" />;
  if (query.isError) {
    body = (
      <div className="kr-stack">
        <p className="pb-body" role="status">
          Задания не загрузились.
        </p>
        <div className="kr-row">
          <Button
            variant="secondary"
            className="kr-solid"
            onClick={() => {
              void query.refetch();
            }}
          >
            Загрузить ещё раз
          </Button>
        </div>
      </div>
    );
  } else if (day !== undefined && states !== null && view !== null) {
    if (view === "start") {
      body = (
        <Start
          day={day}
          states={states}
          onPlay={play}
          onResults={() => {
            show("finish");
          }}
        />
      );
    } else if (view === "finish") {
      body = (
        <Finish
          day={day}
          states={states}
          played={played}
          onPlay={play}
          onAnnounce={setAnnouncement}
        />
      );
    } else if (modeState !== null) {
      body = (
        <Play
          key={view}
          mode={view}
          prompts={day[view]}
          state={modeState}
          onChange={(next) => {
            change(view, next);
          }}
          onAnnounce={setAnnouncement}
        />
      );
    }
  }

  return (
    <div className="pb-root kr-proto kr-krill-page" lang="ru">
      <Stage mode={scene.ladder} route={scene.route} rest={scene.rest} beat={beat} />
      <div className="kr-krill-ui" data-ladder={scene.ladder !== null}>
        <a className="kr-skip" href="#main">
          К игре
        </a>
        <header className="kr-krill-top">
          <Link className="pb-btn pb-btn--ghost kr-krill-back" to="/purgatory">
            <IconBack />
            Чистилище
          </Link>
          <div className="kr-krill-head">
            <h1 className="kr-krill-name">{KRILLIONER_NAME}</h1>
            <p className="pb-caption">{subtitle}</p>
          </div>
        </header>
        <main id="main" className="kr-krill-main" tabIndex={-1}>
          <div ref={panel} className="kr-panel kr-krill-card" tabIndex={-1}>
            {body}
          </div>
        </main>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
