import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackButton } from "@/components/game/FeedbackButton";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { useGameLang } from "@/hooks/use-lang";
import { EN_FEEDBACK, RU_FEEDBACK } from "@/components/game/feedback-words";
import { Loader } from "@/components/games/Loader";
import { Mascot } from "@/components/games/Mascot";
import { NewsNote } from "@/components/games/NewsNote";
import { EN_TUTORIAL, RU_TUTORIAL, useTutorial } from "@/components/games/Tutorial";
import type { TutorialWords } from "@/components/games/Tutorial";
import { daysWord } from "@/components/game/SignInPrompt";
import { Button } from "@/design-system/reading-room/Button";
import { GameScreen } from "@/design-system/reading-room/GameScreen";
import { IconBack, IconCalendar, IconRules } from "@/design-system/reading-room/Icons";
import { dayOutcomeOf, useDayAnalytics } from "@/hooks/use-day-analytics";
import { track } from "@/lib/analytics";
import { useDayStatsEvents } from "@/hooks/use-day-stats-events";
import { useDayPlace } from "@/hooks/use-results";
import { useTakenDays } from "@/hooks/use-taken-days";
import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import { lessonOf } from "@/lib/games/lessons";
import { mascotReact } from "@/lib/games/mascot-store";
import { markNewsSeen, unseenNewsOf } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import { entryOf, loadProgress, playedDaysOf } from "@/lib/games/progress";
import { shouldShowGameIntro } from "@/lib/onboarding";
import { localGame } from "@/lib/hub/games";
import type { GameRoute, HubGame } from "@/lib/hub/games";
import { LEGACY_ADAPTERS } from "@/lib/legacy/index";
import { readLegacyDay } from "@/lib/legacy/storage";
import { END_SCREEN_STREAK, legacyStreak } from "@/lib/legacy/streak";
import { dayResultOf, RESULTS_GAMES } from "@/lib/results/games";
import { standingOf } from "@/lib/results/lead";

import { DayFactsContext } from "./day-facts";
import { DayReport } from "./DayReport";
import type { ResultsRoute } from "./GameResults";

/** Words of the shell, so an English game gets an English shell. */
export interface ShellWords {
  /** Language tag of the game. */
  lang: string;
  /** Back link. */
  back: string;
  /** Name of the «?» button, which opens the lesson, and title of the written rules. */
  rules: string;
  /** One line under the dialog title. */
  rulesNote: string;
  /** Start button of the first-visit screen. */
  play: string;
  /** Word before the day number. */
  day: string;
  /** Shown while the day loads. */
  loading: string;
  /** Skip link. */
  skip: string;
  /** Name of the archive: the header link to the game's archive page. */
  archive: string;
  /** Mark of a day after today, open only to the site owner (the original's "превью"). */
  future: string;
  /** The streak line of a finished day. */
  streak: (days: number) => string;
  /** The best streak, shown when it is longer than the current one. */
  record: (days: number) => string;
  /** Note under the streak when the day was finished from the archive. */
  notCounted: string;
  /** Label of the button that hides a news note. */
  dismiss: string;
  /** Words of the interactive lesson. */
  tutorial: TutorialWords;
}

/** Russian words of the shell. */
export const RU_WORDS: ShellWords = {
  back: "Все игры",
  day: "День",
  lang: "ru",
  loading: "Загрузка…",
  play: "Играть",
  archive: "Архив",
  future: "превью",
  streak: (days) => `Серия: ${String(days)} ${daysWord(days)}`,
  record: (days) => ` · рекорд ${String(days)}`,
  notCounted: "Этот день пройден из архива и в серию не идёт.",
  dismiss: "Скрыть",
  tutorial: RU_TUTORIAL,
  rules: "Как играть",
  rulesNote: "Одна игра в день.",
  skip: "К игре",
};

/** English words of the shell. */
export const EN_WORDS: ShellWords = {
  back: "All games",
  day: "Day",
  lang: "en",
  loading: "Loading…",
  play: "Play",
  archive: "Archive",
  future: "preview",
  streak: (days) => `Streak: ${String(days)}`,
  record: (days) => ` · best ${String(days)}`,
  notCounted: "This day was finished from the archive and does not count for the streak.",
  dismiss: "Hide",
  tutorial: EN_TUTORIAL,
  rules: "How to play",
  rulesNote: "One game a day.",
  skip: "Skip to the game",
};

/** Address of a game's archive page. */
type ArchiveRoute = `${Exclude<GameRoute, "/kotoryb">}/archive`;

export interface GameShellProps {
  /** The game, as listed on the hub. */
  game: HubGame;
  /** Words of the shell; by default those of the game's language (`useGameLang`). */
  words?: ShellWords;
  /** Today's day index, or null until known. */
  day: number | null;
  /** Whether the saved progress has been read and the day's data loaded. */
  ready: boolean;
  /** Whether the player has seen the rules. */
  rulesSeen: boolean;
  /** Marks the rules as seen. */
  onDismissRules: () => void;
  /** The rules, shown on the first visit and in the dialog. */
  rules: ReactNode;
  /** Name of the current step; focus moves to the game when it changes. */
  phase: string;
  /** Text for screen readers when something happens. */
  announcement: string;
  /** Sticky bottom actions of the current step. */
  footer?: ReactNode;
  /** Decorative layer, such as confetti. */
  overlay?: ReactNode;
  /** The game itself. */
  children: ReactNode;
}

/**
 * The frame every game prototype shares: header, title with illustration, first-visit rules, sticky actions,
 * and live announcements.
 *
 * @param props - Shell props.
 * @returns The game page.
 */
export function GameShell(props: GameShellProps): ReactElement {
  const lang = useGameLang(props.game.id);
  const {
    words = lang === "en" ? EN_WORDS : RU_WORDS,
    day,
    ready,
    rulesSeen,
    onDismissRules,
    rules,
    phase,
    announcement,
  } = props;
  const game = localGame(props.game, words.lang === "en" ? "en" : "ru");
  const [rulesOpen, setRulesOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const lastPhase = useRef<string | null>(null);
  const [replay, setReplay] = useState(false);
  const [firstVisit, setFirstVisit] = useState<boolean | null>(null);
  const [news, setNews] = useState<NewsItem | null>(null);
  const progress = ready ? loadProgress() : null;
  const firstIntro =
    firstVisit ??
    (progress !== null && shouldShowGameIntro(rulesSeen, playedDaysOf(progress, game.id)));
  const intro = ready && (firstIntro || replay);
  const today = ready ? dayIndexSince(game.anchor, Date.now()) : null;
  const dayEntry = progress === null || day === null ? null : entryOf(progress, game.id, day);
  const dayDone = dayEntry?.finished === true;
  const dayStarted = dayEntry !== null;
  useEffect(() => {
    if (ready && firstVisit === null) {
      setFirstVisit(firstIntro);
      // Once per page: the game screen reached; `first_visit` = the lesson opens by itself.
      track("game_opened", {
        day,
        finished: dayDone,
        first_visit: firstIntro,
        game: game.id,
        is_today: day !== null && day === today,
        started: dayStarted,
      });
      if (firstIntro) {
        onDismissRules();
      }
      // A change note is for returning players; a new one never knew the old way, so it is marked seen unshown.
      const noteLang = words.lang === "en" ? "en" : "ru";
      const item = unseenNewsOf(game.id, noteLang);
      if (item !== null) {
        markNewsSeen(game.id);
        if (!firstIntro) {
          setNews(item);
        }
      }
    }
  }, [
    ready,
    firstVisit,
    firstIntro,
    onDismissRules,
    game.id,
    words.lang,
    day,
    today,
    dayDone,
    dayStarted,
  ]);
  const closeIntro = (): void => {
    setReplay(false);
    setFirstVisit(false);
  };
  const lesson = lessonOf(game.id, words.lang);
  const tutorial = useTutorial({
    active: intro,
    lesson,
    onDone: closeIntro,
    onRules: () => {
      track("rules_opened", { game: game.id, kind: "text", from: "lesson" });
      setRulesOpen(true);
    },
    words: words.tutorial,
  });
  const lessonShown = intro && tutorial.body !== null;
  let shown = phase;
  if (intro) {
    shown = lessonShown ? tutorial.phase : "intro";
  }
  const playing = ready && !intro;
  const archiveRoute: ArchiveRoute | null =
    game.route === null || game.route === "/kotoryb" ? null : `${game.route}/archive`;
  const resultsSpec = RESULTS_GAMES.get(game.id);
  const resultsRoute: ResultsRoute | null =
    game.route === null || game.route === "/kotoryb" ? null : `${game.route}/results`;
  useDayStatsEvents(resultsSpec, day, dayEntry !== null, dayDone);
  // Same query as DayReport's place line, so both read one request.
  const place = useDayPlace(
    resultsSpec?.legacyId ?? "",
    day ?? -1,
    resultsSpec !== undefined && day !== null && dayDone
      ? dayResultOf(resultsSpec, readLegacyDay(resultsSpec.legacyId, day))
      : null,
  );
  const dayFacts = {
    elapsedMs: dayEntry?.elapsedMs ?? 0,
    ...standingOf(dayDone ? place : null),
  };
  useDayAnalytics(
    game.id,
    progress === null ? null : day,
    day !== null && day === today,
    dayEntry !== null,
    dayDone,
    () => dayOutcomeOf(resultsSpec, day),
  );
  const legacyId = LEGACY_ADAPTERS.find((adapter) => adapter.game === game.id)?.legacyId;
  const taken = useTakenDays(game.id, progress);
  const dayTaken = dayDone || (day !== null && taken.has(day));
  const streak =
    dayTaken && today !== null && legacyId !== undefined && END_SCREEN_STREAK.has(game.id)
      ? legacyStreak(legacyId, game.anchor, today, taken)
      : null;

  useEffect(() => {
    if (playing) {
      mascotReact(game.id, "hello");
    }
  }, [playing, game.id]);

  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = shown;
    if (previous !== null && previous !== shown && ready) {
      panel.current?.focus();
    }
  }, [shown, ready]);

  let subtitle: string | null = null;
  if (day !== null) {
    const date = new Intl.DateTimeFormat(words.lang, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateSince(game.anchor, day));
    subtitle = `${words.day} ${String(day)} · ${date}${today !== null && day > today ? ` · ${words.future}` : ""}`;
  }

  let body: ReactNode = <Loader label={words.loading} />;
  let footer: ReactNode;
  if (lessonShown) {
    ({ body, footer } = tutorial);
  } else if (intro) {
    body = (
      <>
        <h2 className="pb-question">{words.rules}</h2>
        {rules}
      </>
    );
    footer = (
      <Button fullWidth className="kr-bubbles" onClick={closeIntro}>
        {words.play}
      </Button>
    );
  } else if (ready) {
    body = props.children;
    ({ footer } = props);
  }

  return (
    <div className="pb-root kr-proto" lang={words.lang}>
      <GameScreen
        title={game.name}
        subtitle={subtitle}
        color={game.color}
        illustration={game.illustration}
        mascot={<Mascot game={game.id} idle={game.illustration} />}
        skipLabel={words.skip}
        header={
          <header className="pb-header">
            <div className="pb-header__inner">
              <Link className="pb-btn pb-btn--ghost" to="/">
                <IconBack />
                {words.back}
              </Link>
              <div className="pb-header__actions">
                <Button
                  variant="icon"
                  aria-label={words.rules}
                  onClick={() => {
                    track("rules_opened", {
                      from: "header",
                      game: game.id,
                      kind: lesson === null ? "text" : "lesson",
                    });
                    if (lesson === null) {
                      setRulesOpen(true);
                    } else {
                      setReplay(true);
                    }
                  }}
                >
                  <IconRules />
                </Button>
                {archiveRoute === null ? null : (
                  <Link
                    className="pb-btn pb-btn--icon kr-navlink"
                    to={archiveRoute}
                    aria-label={words.archive}
                  >
                    <IconCalendar />
                  </Link>
                )}
                <FeedbackButton words={words.lang === "en" ? EN_FEEDBACK : RU_FEEDBACK} />
                <ThemeSwitch />
                <LangSwitch />
              </div>
            </div>
          </header>
        }
        footer={footer}
        overlay={intro ? null : props.overlay}
      >
        <div ref={panel} className="kr-panel" tabIndex={-1}>
          <div data-share-slot="" />
          {playing && news !== null ? (
            <NewsNote
              item={news}
              lang={words.lang === "en" ? "en" : "ru"}
              dismissLabel={words.dismiss}
              onDismiss={() => {
                setNews(null);
              }}
            />
          ) : null}
          <DayFactsContext.Provider value={dayFacts}>{body}</DayFactsContext.Provider>
          {playing && day !== null && dayDone && resultsSpec !== undefined ? (
            <DayReport
              spec={resultsSpec}
              lang={words.lang === "en" ? "en" : "ru"}
              day={day}
              elapsedMs={dayEntry?.elapsedMs ?? 0}
              route={resultsRoute}
              isToday={day === today}
            />
          ) : null}
          {playing && day !== null && streak !== null ? (
            <p className="kr-streak">
              <span aria-hidden="true">🔥 </span>
              <strong>{words.streak(streak.current)}</strong>
              {streak.max > streak.current ? (
                <span className="kr-streak__rec">{words.record(streak.max)}</span>
              ) : null}
              {streak.counted.includes(day) ? null : (
                <span className="kr-streak__note">{words.notCounted}</span>
              )}
            </p>
          ) : null}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {lessonShown ? tutorial.status : announcement}
        </p>
      </GameScreen>
      <Dialog open={rulesOpen} onOpenChange={setRulesOpen}>
        <DialogContent className="pb-root kr-dialog" lang={words.lang}>
          <DialogHeader>
            <DialogTitle className="kr-dialog__title">{words.rules}</DialogTitle>
            <DialogDescription className="pb-body pb-muted">{words.rulesNote}</DialogDescription>
          </DialogHeader>
          {rules}
        </DialogContent>
      </Dialog>
    </div>
  );
}
