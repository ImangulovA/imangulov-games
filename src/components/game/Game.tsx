import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

import { Loader } from "@/components/games/Loader";
import { Mascot } from "@/components/games/Mascot";
import { RU_TUTORIAL, useTutorial } from "@/components/games/Tutorial";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import hook from "@/design-system/reading-room/assets/kotoryb-hook.webp";
import { GameScreen } from "@/design-system/reading-room/GameScreen";
import { useAccount } from "@/hooks/use-account";
import { useDayAnalytics } from "@/hooks/use-day-analytics";
import { track } from "@/lib/analytics";
import { usePlayer } from "@/hooks/use-player";
import { decodeReveal, isAccepted } from "@/lib/game/answer";
import { lenientMatch } from "@/lib/games/lenient";
import { currentDay, formatDay, resolveDay } from "@/lib/game/calendar";
import { dayQuery } from "@/lib/game/day";
import {
  computeStats,
  dateKey,
  emptyRecord,
  GREAT_SCORE,
  isFinished,
  isStarted,
  pointsOf,
  recordOf,
} from "@/lib/game/player";
import type { DayRecord, Player, Result } from "@/lib/game/player";
import { kotorybElapsed } from "@/lib/game/kotoryb-time";
import { makeTimer } from "@/lib/game/timer";
import type { PlayTimer } from "@/lib/game/timer";
import { submitOpen } from "@/lib/game/stats-api";
import { lessonOf } from "@/lib/games/lessons";
import { mascotReact } from "@/lib/games/mascot-store";
import { shouldShowRules, shouldShowSignInPrompt } from "@/lib/onboarding";

import { EndPanel } from "./EndPanel";
import { RulesDialog } from "./GameDialogs";
import { KotorybHeader } from "./KotorybHeader";
import { GUESS_FORM_ID, PuzzlePanel } from "./PuzzlePanel";
import { RevealPanel, revealStatus } from "./RevealPanel";

interface Answer {
  /** Day being played. */
  dayIndex: number;
  /** Index of today's day. */
  today: number;
  /** Index of the article. */
  index: number;
  /** Outcome to save. */
  result: Result;
  /** Typed guess, or null to keep the saved one. */
  guess: string | null;
  /** Current time in ms since epoch. */
  now: number;
  /** The day's timer, or null before it is made. */
  timer: PlayTimer | null;
}

function withResult(player: Readonly<Player>, answer: Readonly<Answer>): Player {
  const { dayIndex, today, index, result, guess, now, timer } = answer;
  const before = recordOf(player, dayIndex);
  const record = before ?? emptyRecord(dayIndex === today);
  const date = dateKey(now);
  const results = record.results.with(index, result);
  const next: DayRecord = {
    ...record,
    guesses: guess === null ? record.guesses : record.guesses.with(index, guess.trim()),
    results,
  };
  const elapsedMs = kotorybElapsed(before, timer, isFinished(next));
  if (elapsedMs !== undefined) {
    next.elapsedMs = elapsedMs;
  }
  return {
    ...player,
    days: { ...player.days, [String(dayIndex)]: next },
    playedDates: player.playedDates.includes(date)
      ? player.playedDates
      : [...player.playedDates, date],
  };
}

/**
 * The whole Которыб game: first-visit rules, the articles, the answers and the results of the day.
 *
 * @param props - The day asked for in the address, if any; today's day otherwise.
 * @returns The game page.
 */
export function Game(props: { requestedDay: number | undefined }): ReactElement {
  const { player, now, setPlayer } = usePlayer();
  const account = useAccount();
  const [revealed, setRevealed] = useState<number | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [introLatch, setIntroLatch] = useState<boolean | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const lastPhase = useRef<string | null>(null);

  const today = now === null ? null : currentDay(now);
  const dayIndex = now === null ? null : resolveDay(props.requestedDay, now);
  const query = useQuery({ ...dayQuery(dayIndex ?? 0), enabled: dayIndex !== null });
  const day = query.data;
  const ready =
    player !== null && now !== null && today !== null && dayIndex !== null && day !== undefined;
  const record = ready ? (recordOf(player, dayIndex) ?? emptyRecord(dayIndex === today)) : null;
  useDayAnalytics(
    "kotoryb",
    ready ? dayIndex : null,
    dayIndex !== null && dayIndex === today,
    isStarted(record),
    isFinished(record),
    () => ({
      ms: record?.elapsedMs ?? null,
      score: record === null ? null : pointsOf(record.results),
    }),
  );

  // Active play time of the day, kept the way GameShell games keep it (use-game-day.ts): invisible while playing,
  // saved with each answer, restarted on return to an unfinished day.
  const timer = useRef<PlayTimer | null>(null);
  const latestPlayer = useRef(player);
  latestPlayer.current = player;
  const playerLoaded = player !== null;
  useEffect(() => {
    const current = latestPlayer.current;
    const before = dayIndex === null || current === null ? null : recordOf(current, dayIndex);
    const made = dayIndex === null || current === null ? null : makeTimer(before?.elapsedMs ?? 0);
    if (made !== null && isStarted(before) && !isFinished(before)) {
      made.start();
    }
    timer.current = made;
    return () => {
      made?.destroy();
      timer.current = null;
    };
  }, [dayIndex, playerLoaded]);
  const onboarding = ready
    ? {
        now,
        playedDays: player.playedDates.length,
        rulesSeen: player.rulesSeen,
        signedIn: account.user !== null || account.available !== true,
        snoozedAt: player.snoozedAt,
      }
    : null;
  const open = record === null ? -1 : record.results.indexOf(null);
  let phase = "loading";
  if (onboarding !== null) {
    // The lesson, opened by the «?» button, covers an open reveal; the reveal is back once the lesson ends.
    if (introLatch ?? shouldShowRules(onboarding)) {
      phase = "intro";
    } else if (revealed === null) {
      phase = open === -1 ? "end" : `puzzle-${String(open)}`;
    } else {
      phase = `reveal-${String(revealed)}`;
    }
  }

  const onboardingReady = onboarding !== null;
  const dayStarted = isStarted(record);
  const dayFinished = isFinished(record);
  const firstIntro = onboarding !== null && shouldShowRules(onboarding);
  useEffect(() => {
    if (onboardingReady && introLatch === null) {
      setIntroLatch(firstIntro);
      // Once per page, as GameShell sends it for the other games.
      track("game_opened", {
        day: dayIndex,
        finished: dayFinished,
        first_visit: firstIntro,
        game: "kotoryb",
        is_today: dayIndex !== null && dayIndex === today,
        started: dayStarted,
      });
      if (firstIntro && player !== null) {
        setPlayer({ ...player, rulesSeen: true });
      }
    }
  }, [
    onboardingReady,
    introLatch,
    firstIntro,
    player,
    setPlayer,
    dayIndex,
    today,
    dayFinished,
    dayStarted,
  ]);

  const tutorial = useTutorial({
    active: phase === "intro",
    lesson: lessonOf("kotoryb"),
    onDone: () => {
      setIntroLatch(false);
    },
    onRules: () => {
      track("rules_opened", { from: "lesson", game: "kotoryb", kind: "text" });
      setRulesOpen(true);
    },
    words: RU_TUTORIAL,
  });
  const focusPhase = phase === "intro" ? tutorial.phase : phase;
  const playing = phase.startsWith("puzzle-");

  useEffect(() => {
    if (playing) {
      mascotReact("kotoryb", "hello");
    }
  }, [playing]);

  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = focusPhase;
    if (previous !== null && previous !== "loading" && previous !== focusPhase) {
      panel.current?.focus();
    }
  }, [focusPhase]);

  const save = (index: number, result: Result, guess: string | null): void => {
    if (player !== null && now !== null && today !== null && dayIndex !== null) {
      setPlayer(
        withResult(player, {
          dayIndex,
          guess,
          index,
          now: Date.now(),
          result,
          timer: timer.current,
          today,
        }),
      );
    }
  };

  const answer = (index: number, result: Result, guess: string): void => {
    save(index, result, guess);
    setRevealed(index);
    const title = decodeReveal(day?.puzzles[index]?.reveal ?? "");
    setAnnouncement(`${revealStatus(result)}. Правильный ответ: ${title}`);
    if (result === "skip") {
      mascotReact("kotoryb", "step");
    } else {
      mascotReact("kotoryb", result === "lose" ? "bad" : "good");
    }
  };

  const guess = async (index: number, text: string): Promise<void> => {
    const puzzle = day?.puzzles[index];
    const accepted =
      (await isAccepted(text, puzzle?.accept ?? [])) ||
      (puzzle !== undefined && lenientMatch(text, decodeReveal(puzzle.reveal)));
    answer(index, accepted ? "win" : "lose", text);
  };

  const next = (): void => {
    setRevealed(null);
    setAnnouncement("");
    setCelebrate(open === -1 && record !== null && pointsOf(record.results) >= GREAT_SCORE);
  };
  const nextRef = useRef<(() => void) | null>(null);
  nextRef.current = revealed === null || phase === "intro" ? null : next;

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const busy = document.activeElement?.closest(
        "a, button, input, textarea, select, [role=dialog]",
      );
      const go = nextRef.current;
      if (go === null || event.key !== "Enter" || event.repeat || event.isComposing || busy) {
        return;
      }
      event.preventDefault();
      go();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const change = (index: number, result: Result): void => {
    save(index, result, null);
    setAnnouncement(revealStatus(result));
  };

  let body: ReactNode = query.isError ? (
    <p className="pb-body" role="status">
      Не удалось загрузить этот день. Обновите страницу.
    </p>
  ) : (
    <Loader label="Загрузка…" />
  );
  let footer: ReactNode;
  let overlay: ReactNode = null;

  if (ready && record !== null && onboarding !== null) {
    const puzzle = day.puzzles[revealed ?? open];
    const result = revealed === null ? null : (record.results[revealed] ?? null);
    if (phase === "intro") {
      ({ body, footer } = tutorial);
    } else if (revealed !== null && puzzle !== undefined && result !== null) {
      body = (
        <RevealPanel
          puzzle={puzzle}
          index={revealed}
          results={record.results}
          result={result}
          onClaim={() => {
            change(revealed, "half");
          }}
          onUnclaim={() => {
            change(revealed, "lose");
          }}
          onOpenArticle={() => {
            submitOpen(dayIndex, revealed);
          }}
        />
      );
      footer = (
        <Button
          fullWidth
          aria-keyshortcuts="Enter"
          onClick={() => {
            next();
          }}
        >
          {open === -1 ? "К итогам" : "Дальше"}
        </Button>
      );
    } else if (puzzle === undefined) {
      overlay = celebrate ? <Confetti /> : null;
      body = (
        <EndPanel
          day={day}
          dayIndex={dayIndex}
          isToday={dayIndex === today}
          record={record}
          stats={computeStats(player, today)}
          promptDays={shouldShowSignInPrompt(onboarding) ? onboarding.playedDays : null}
          now={now}
          onSignIn={() => {
            setAccountOpen(true);
          }}
          onLater={() => {
            setPlayer({ ...player, snoozedAt: Date.now() });
          }}
          onAnnounce={setAnnouncement}
        />
      );
    } else {
      body = (
        <PuzzlePanel
          key={open}
          puzzle={puzzle}
          index={open}
          results={record.results}
          onGuess={(text) => {
            void guess(open, text);
          }}
        />
      );
      footer = (
        <div className="kr-actions">
          <Button type="submit" form={GUESS_FORM_ID} fullWidth>
            Угадать
          </Button>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              answer(open, "skip", "");
            }}
          >
            Пропустить
          </Button>
        </div>
      );
    }
  }

  let subtitle: string | null = null;
  if (dayIndex !== null) {
    subtitle = `День ${String(dayIndex)} · ${formatDay(dayIndex)}${dayIndex === today ? "" : " · архив"}`;
  }

  return (
    <div className="pb-root">
      <GameScreen
        title="Которыб"
        color="var(--pb-game-kotoryb)"
        illustration={hook}
        mascot={<Mascot game="kotoryb" idle={hook} />}
        subtitle={subtitle}
        header={
          <KotorybHeader
            open={accountOpen}
            onOpenChange={setAccountOpen}
            onLesson={() => {
              track("rules_opened", { from: "header", game: "kotoryb", kind: "lesson" });
              setIntroLatch(true);
            }}
          />
        }
        footer={footer}
        overlay={overlay}
      >
        <div ref={panel} className="kr-panel" tabIndex={-1}>
          <div data-share-slot="" />
          {body}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {phase === "intro" ? tutorial.status : announcement}
        </p>
      </GameScreen>
      <RulesDialog
        open={rulesOpen}
        onClose={() => {
          setRulesOpen(false);
        }}
        total={day?.puzzles.length ?? 0}
      />
    </div>
  );
}
