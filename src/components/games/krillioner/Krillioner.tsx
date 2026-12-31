import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { EN_TUTORIAL, RU_TUTORIAL, useTutorial } from "@/components/games/Tutorial";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { Button } from "@/design-system/reading-room/Button";
import { IconBack, IconCalendar, IconRules } from "@/design-system/reading-room/Icons";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { track } from "@/lib/analytics";
import { gameDayQuery } from "@/lib/games/day-data";
import {
  bankOf,
  COMMON_START,
  formatRub,
  isFinished,
  isRevealed,
  krillionerDaySchema,
  MODE_NAMES,
  modeEvents,
  MODES,
  poseAfter,
  PROMPT_SECONDS,
  resumeClock,
  routeOf,
  shownDay,
  startMode,
} from "@/lib/games/krillioner";
import type {
  KrillionerDay,
  KrillionerEdition,
  Mode,
  ModeState,
  Pose,
} from "@/lib/games/krillioner";
import { lessonOf } from "@/lib/games/lessons";
import type { Lang } from "@/lib/lang";
import { shouldShowGameIntro } from "@/lib/onboarding";

import { useEdition } from "./edition";
import { Finish } from "./Finish";
import {
  loadIntroSeen,
  loadModeState,
  markIntroSeen,
  markSolved,
  saveModeState,
  useKrillionerSynced,
} from "./net";
import { Play } from "./Play";
import { Stage } from "./Stage";
import type { Beat } from "./Stage";
import { useKrillionerToday } from "./use-today";

const NBSP = "\u00A0";
/** From this stretch on (the street outside the TV centre, 1 000 000 ₽) the shrimp ends the day happy. */
const FAR = 5;
/** Which screen is up; "intro" is the «Как играть» lesson. */
type View = "intro" | "start" | "finish" | Mode;

type States = Record<Mode, ModeState | null>;

/** Where the chair stands on the road, how the shrimp looks, and whose ladder is up. */
interface SceneAt {
  /** Stretches from the host's desk. */
  route: number;
  rest: Pose;
  /** Mode whose ladder to show, or null. */
  ladder: Mode | null;
}

const RU_WORDS = {
  ahead: "превью",
  archive: "Архив",
  about: {
    common: `В банке ${formatRub(COMMON_START, NBSP)}. Самый частый ответ бесплатен; чем ответ реже, тем больше потеря.`,
    rare: `Чем реже ответ, тем больше денег: от ${formatRub(100, NBSP)} до ${formatRub(1_000_000, NBSP)} за задание.`,
  },
  back: "Все игры",
  day: "День",
  failed: "Задания не загрузились.",
  howTo: "Как играть",
  loading: "Загружаем задания",
  play: "Играть",
  results: "Итоги",
  retry: "Загрузить ещё раз",
  /** First on the start screen in both languages (Amal, 2026-12-21). */
  robots:
    "Пока в игре не так много настоящих людей, поэтому распределение догадок оценивают судьи-роботы. Надеемся, скоро это изменится!",
  rules: [
    "Ответов можно вводить сколько угодно: засчитывается первый принятый.",
    "Ответ не из списка проверит судья.",
    "Каждый режим играется один раз; результат хранится в этом браузере.",
  ],
  skip: "К игре",
  /** Shown only in the English interface (DESIGN § 3.5 item 2). */
  warning: "",
  prompts: (count: number, seconds: number): string =>
    `${String(count)} заданий, на каждое ${String(seconds)} секунд.`,
};
type Words = typeof RU_WORDS;
const EN_WORDS: Words = {
  ahead: "preview",
  archive: "Archive",
  about: {
    common: `The bank starts at ${formatRub(COMMON_START, NBSP, "en")}. The most common answer costs nothing; the rarer the answer, the more you lose.`,
    rare: `The rarer the answer, the more money: from ${formatRub(100, NBSP, "en")} to ${formatRub(1_000_000, NBSP, "en")} per prompt.`,
  },
  back: "All games",
  day: "Day",
  failed: "The prompts did not load.",
  howTo: "How to play",
  loading: "Loading the prompts",
  play: "Play",
  results: "Results",
  retry: "Load again",
  robots:
    "There are not many real players yet, so robot judges estimate how the guesses spread. We hope that changes soon!",
  rules: [
    "Type as many answers as you like: the first accepted one counts.",
    "A judge checks answers off our list.",
    "Each mode is played once; the result is kept in this browser.",
  ],
  skip: "Skip to the game",
  warning:
    "Heads-up: many prompts come from our Russian edition, so Russian names, places and culture can and will come up. Any valid answer counts, wherever it comes from, and the rarer it is, the more it pays.",
  prompts: (count: number, seconds: number): string =>
    `${String(count)} prompts, ${String(seconds)} seconds each.`,
};

/** The IT Edition's note on languages, in place of the English interface's warning (Amal 2026-12-30). */
const IT_WARNING: Readonly<Record<Lang, string>> = {
  en: "Answers in English or Russian count the same.",
  ru: "Ответы по-русски и по-английски засчитываются одинаково.",
};

/**
 * Words of the page in one language.
 *
 * @param lang - Language of the interface.
 * @param edition - The edition; the IT Edition has its own note on languages.
 * @returns The words.
 */
function wordsOf(lang: Lang, edition?: Readonly<KrillionerEdition>): Words {
  const words = lang === "en" ? EN_WORDS : RU_WORDS;
  return edition?.id === "krillioner-it" ? { ...words, warning: IT_WARNING[lang] } : words;
}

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
  if (view === "start" || view === "intro" || states === null) {
    return { ladder: null, rest: "think", route: 0 };
  }
  if (view === "finish") {
    const route = Math.max(0, ...played.map((mode) => routeOf(states[mode]?.answers ?? [])));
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
    route: routeOf(state.answers),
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
 * Screen after a sync brought this day from another device: never a running mode, so this device's clock and the
 * reveal's auto-advance do not move a game the player is playing elsewhere; a tap on the start screen resumes it here.
 *
 * @param day - The day.
 * @param states - States of both modes.
 * @returns The start or the finish screen.
 */
function restingView(day: Readonly<KrillionerDay>, states: Readonly<States>): View {
  const view = firstView(day, states);
  return view === "start" || view === "finish" ? view : "start";
}

/**
 * The start screen: the rules and the two modes.
 *
 * @param props - The day's states and what to do on a choice.
 * @param props.day - The day.
 * @param props.states - States of both modes.
 * @param props.onPlay - Opens a mode.
 * @param props.onResults - Opens the results.
 * @param props.lang - Language of the interface.
 * @returns The screen.
 */
function Start(props: {
  day: Readonly<KrillionerDay>;
  states: Readonly<States>;
  onPlay: (mode: Mode) => void;
  onResults: () => void;
  lang: Lang;
}): ReactElement {
  const { day, states, onPlay, onResults, lang } = props;
  const edition = useEdition();
  const words = wordsOf(lang, edition);
  return (
    <div className="kr-stack">
      <p className="pb-body kr-krill-warning">{words.robots}</p>
      {words.warning === "" ? null : <p className="pb-body kr-krill-warning">{words.warning}</p>}
      <ul className="pb-body kr-krill-rules">
        <li>{words.prompts(day.rare.length, PROMPT_SECONDS)}</li>
        {words.rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
      {edition.modes.map((mode) => {
        const state = states[mode];
        const done = state !== null && isFinished(state, day[mode]);
        return (
          <section key={mode} className="kr-krill-mode" aria-labelledby={`krillioner-mode-${mode}`}>
            <h2 id={`krillioner-mode-${mode}`} className="kr-card__title">
              {MODE_NAMES[lang][mode]}
            </h2>
            <p className="pb-body">{words.about[mode]}</p>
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
                {done ? words.results : words.play}
              </Button>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Props of {@link Krillioner}. */
export interface KrillionerProps {
  /** Day asked for in the address (`?day=N`, from the archive); the newest day when left out. */
  requestedDay?: number | undefined;
}

/**
 * «Кто хочет стать криллионером?»: one day in two modes, a judge for answers outside the list, the
 * share text and picture at the end. Days before the newest open from the archive and count as archive plays.
 *
 * @param props - The day asked for.
 * @returns The game page.
 */
function KrillionerOn(props: KrillionerProps & { today: number }): ReactElement {
  // Days after today open only for the site owner, up to the newest built day (as `openDay` in the other games).
  const owner = useAccount().user?.admin === true;
  const edition = useEdition();
  const dayIndex = shownDay(props.requestedDay, props.today, owner ? edition.lastDay : props.today);
  const archive = dayIndex < props.today;
  const ahead = dayIndex > props.today;
  const query = useQuery(gameDayQuery(edition.id, dayIndex, krillionerDaySchema));
  const { lang } = useLang();
  const words = wordsOf(lang, edition);
  const day = query.data;
  const [states, setStates] = useState<States | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [beat, setBeat] = useState<Beat | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const lastStep = useRef<string | null>(null);

  // The sign-in check above also starts the sync, so a day played on another device comes in.
  const [revision, setRevision] = useState(0);
  const fromSync = useRef(false);
  useKrillionerSynced(
    dayIndex,
    useCallback(() => {
      setRevision((each) => each + 1);
    }, []),
    edition,
  );

  useEffect(() => {
    const now = Date.now();
    const load = (mode: Mode): ModeState | null => {
      if (!edition.modes.includes(mode)) {
        return null;
      }
      const saved = loadModeState(mode, dayIndex, edition);
      return saved === null ? null : resumeClock(saved, now);
    };
    setStates({ common: load("common"), rare: load("rare") });
    if (revision > 0) {
      // A newer record of this day came from the account: show it on a resting screen.
      fromSync.current = true;
      setView(null);
    }
  }, [dayIndex, revision, edition]);

  useEffect(() => {
    if (day !== undefined && states !== null && view === null) {
      // The lesson opens by itself once, and never for a player who has started a mode.
      const started = MODES.filter((mode) => states[mode] !== null).length;
      if (shouldShowGameIntro(loadIntroSeen(edition), started)) {
        markIntroSeen(edition);
        setView("intro");
      } else {
        setView(fromSync.current ? restingView(day, states) : firstView(day, states));
      }
    }
  }, [day, states, view, edition]);

  const show = (next: View): void => {
    setView(next);
    window.scrollTo({ top: 0 });
    panel.current?.focus({ preventScroll: true });
  };

  const tutorial = useTutorial({
    active: view === "intro",
    lesson: lessonOf(edition.id, lang),
    onDone: () => {
      if (day !== undefined && states !== null) {
        show(firstView(day, states));
      }
    },
    words: lang === "en" ? EN_TUTORIAL : RU_TUTORIAL,
  });

  // Each new step of the lesson takes the focus, as a new screen does.
  const step = view === "intro" ? tutorial.phase : null;
  useEffect(() => {
    const previous = lastStep.current;
    lastStep.current = step;
    if (previous !== null && step !== null && previous !== step) {
      panel.current?.focus({ preventScroll: true });
    }
  }, [step]);

  const change = (mode: Mode, next: ModeState): void => {
    saveModeState(mode, dayIndex, next, edition);
    if (day !== undefined) {
      // Same events as the other games, so the reports count this game too; the mode tells the two apart.
      const base = { day: dayIndex, game: edition.id, is_today: dayIndex === props.today, mode };
      for (const event of modeEvents(states?.[mode] ?? null, next, day[mode])) {
        track(
          event,
          event === "day_finished"
            ? { ...base, ms: null, score: bankOf(mode, next.answers) }
            : base,
        );
      }
    }
    const before = states?.[mode]?.answers ?? [];
    const done = next.answers.at(-1);
    if (done !== undefined && next.answers.length === before.length + 1) {
      setBeat({
        from: routeOf(before),
        id: `${mode}-${String(next.answers.length)}`,
        step: done.step,
        to: routeOf(next.answers),
      });
    }
    setStates((previous) => (previous === null ? previous : { ...previous, [mode]: next }));
    if (day !== undefined && isFinished(next, day[mode])) {
      // The solved marks count today's play only.
      if (dayIndex === props.today) {
        markSolved(mode, edition);
      }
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
  let subtitle = `${words.day} ${String(dayIndex)}`;
  if (archive) {
    subtitle = `${subtitle} · ${words.archive}`;
  } else if (ahead) {
    subtitle = `${subtitle} · ${words.ahead}`;
  }
  if (view === "rare" || view === "common") {
    subtitle = `${subtitle} · ${MODE_NAMES[lang][view]}`;
  } else if (view === "finish") {
    subtitle = `${subtitle} · ${words.results}`;
  } else if (view === "intro") {
    subtitle = `${subtitle} · ${words.howTo}`;
  }

  let body: ReactNode = <Loader label={words.loading} />;
  if (query.isError) {
    body = (
      <div className="kr-stack">
        <p className="pb-body" role="status">
          {words.failed}
        </p>
        <div className="kr-row">
          <Button
            variant="secondary"
            className="kr-solid"
            onClick={() => {
              void query.refetch();
            }}
          >
            {words.retry}
          </Button>
        </div>
      </div>
    );
  } else if (day !== undefined && states !== null && view !== null) {
    if (view === "intro") {
      body = (
        <div className="kr-krill-lesson">
          {tutorial.body}
          {tutorial.footer}
        </div>
      );
    } else if (view === "start") {
      body = (
        <Start
          day={day}
          states={states}
          lang={lang}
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
          dayIndex={dayIndex}
          archive={archive}
          ahead={ahead}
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
    <div className="pb-root kr-proto kr-krill-page" lang={lang}>
      <Stage mode={scene.ladder} route={scene.route} rest={scene.rest} beat={beat} />
      <div className="kr-krill-ui" data-ladder={scene.ladder !== null}>
        <a className="kr-skip" href="#main">
          {words.skip}
        </a>
        <header className="kr-krill-top">
          <Link className="pb-btn pb-btn--ghost kr-krill-back" to="/">
            <IconBack />
            {words.back}
          </Link>
          <div className="kr-krill-head">
            <h1 className="kr-krill-name">{edition.names[lang]}</h1>
            <p className="pb-caption">{subtitle}</p>
          </div>
          <div className="kr-krill-lang">
            {/* Not during a mode: its clock keeps running and the lesson would eat the prompt's 30 seconds. */}
            {view === "start" || view === "finish" ? (
              <Button
                variant="icon"
                aria-label={words.howTo}
                onClick={() => {
                  show("intro");
                }}
              >
                <IconRules />
              </Button>
            ) : null}
            {view === "start" || view === "finish" ? (
              <Link
                className="pb-btn pb-btn--icon kr-navlink"
                to={`${edition.path}/archive`}
                aria-label={words.archive}
              >
                <IconCalendar />
              </Link>
            ) : null}
            <ThemeSwitch />
            <LangSwitch />
          </div>
        </header>
        <main id="main" className="kr-krill-main" tabIndex={-1}>
          <div ref={panel} className="kr-panel kr-krill-card" tabIndex={-1}>
            {body}
          </div>
        </main>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {view === "intro" ? tutorial.status : announcement}
      </p>
    </div>
  );
}

/**
 * «Кто хочет стать криллионером?» on today's day by the player's clock (Amal 2026-12-21: days switch by date).
 *
 * @param props - The day asked for.
 * @returns The game page.
 */
export function Krillioner(props: KrillionerProps): ReactElement {
  const today = useKrillionerToday();
  const { lang } = useLang();
  return today === null ? (
    <Loader label={wordsOf(lang).loading} />
  ) : (
    <KrillionerOn requestedDay={props.requestedDay} today={today} />
  );
}
