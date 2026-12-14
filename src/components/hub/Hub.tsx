import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";

import { AccountControl } from "@/components/game/AccountControl";
import { FeedbackButton } from "@/components/game/FeedbackButton";
import { SignInPrompt } from "@/components/game/SignInPrompt";
import { Loader } from "@/components/games/Loader";
import { NewsNote } from "@/components/games/NewsNote";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { SYNCED_EVENT } from "@/lib/account/sync";
import { usePlayer } from "@/hooks/use-player";
import { analyticsOff, setAnalyticsOff, track } from "@/lib/analytics";
import { currentDay } from "@/lib/game/calendar";
import { computeStats } from "@/lib/game/player";
import { emptyProgress, loadProgress } from "@/lib/games/progress";
import { markNewsSeen, unseenNewsOf } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import { HUB_GAMES, LIVE_SITE } from "@/lib/hub/games";
import { completedToday, hubShareText } from "@/lib/hub/share";
import { shouldShowSignInPrompt } from "@/lib/onboarding";

import { GameCard } from "./GameCard";

const FULL_DATE = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  weekday: "long",
  year: "numeric",
});

/**
 * The hub: every daily game as a card, the player's progress and the invitation to sign in.
 *
 * @returns The hub page.
 */
export function Hub(): ReactElement {
  const { player, now, setPlayer } = usePlayer();
  const account = useAccount();
  const [accountOpen, setAccountOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState<string | null>(null);
  const [progress, setProgress] = useState(emptyProgress);
  const ready = player !== null && now !== null;
  const [news, setNews] = useState<NewsItem | null>(null);
  const [newsChecked, setNewsChecked] = useState(false);
  useEffect(() => {
    if (player === null || newsChecked) {
      return;
    }
    setNewsChecked(true);
    // Site-wide change notes are for returning players; a new one is marked seen unshown, as in GameShell.
    const item = unseenNewsOf(null);
    if (item !== null) {
      markNewsSeen(null);
      // Returning: Которыб days (player) or any other game's days (progress).
      if (player.playedDates.length > 0 || Object.keys(loadProgress().days).length > 0) {
        setNews(item);
      }
    }
  }, [player, newsChecked]);

  useEffect(() => {
    const refresh = (): void => {
      setProgress(loadProgress());
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(SYNCED_EVENT, refresh);
    return (): void => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(SYNCED_EVENT, refresh);
    };
  }, []);
  const today = now === null ? null : currentDay(now);

  const completed = player === null || now === null ? [] : completedToday(player, progress, now);

  const share = async (): Promise<void> => {
    if (player === null || now === null) {
      return;
    }
    const text = hubShareText(completedToday(player, loadProgress(), now));
    if (text === "") {
      return;
    }
    track("result_shared", { kind: "hub" });
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Результаты скопированы.");
    } catch {
      setFallback(text);
    }
  };

  return (
    <div className="pb-root">
      <div className="kr-hub">
        <a className="kr-skip" href="#main">
          К играм
        </a>
        <header className="kr-hub__top">
          <div className="kr-answer">
            <h1 className="pb-title">Игры дня</h1>
            <p className="pb-body pb-muted">{now === null ? "\u00A0" : FULL_DATE.format(now)}</p>
          </div>
          <div className="kr-hub__actions">
            <FeedbackButton />
            <AccountControl open={accountOpen} onOpenChange={setAccountOpen} />
          </div>
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          {news === null ? null : (
            <NewsNote
              item={news}
              dismissLabel="Скрыть"
              onDismiss={() => {
                setNews(null);
              }}
            />
          )}
          <p className="pb-body kr-lead">
            Новые головоломки каждый день!{"\u00A0"}
            <br />
            Играйте без регистрации или создайте аккаунт, чтобы отслеживать статистику и сохранять
            прогресс на всех устройствах.
          </p>
          {ready &&
          shouldShowSignInPrompt({
            now,
            playedDays: player.playedDates.length,
            rulesSeen: player.rulesSeen,
            signedIn: account.user !== null || account.available !== true,
            snoozedAt: player.snoozedAt,
          }) ? (
            <SignInPrompt
              days={player.playedDates.length}
              onSignIn={() => {
                setAccountOpen(true);
              }}
              onLater={() => {
                setPlayer({ ...player, snoozedAt: Date.now() });
              }}
            />
          ) : null}
          {ready && today !== null ? (
            <ul className="kr-hub__grid">
              {HUB_GAMES.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  player={player}
                  progress={progress}
                  stats={computeStats(player, today)}
                  now={now}
                />
              ))}
            </ul>
          ) : (
            <Loader label="Загрузка…" />
          )}
          <div className="kr-answer">
            <div className="kr-row">
              <Button
                variant="secondary"
                className="kr-solid"
                disabled={completed.length === 0}
                onClick={() => {
                  void share();
                }}
              >
                Поделиться
              </Button>
            </div>
            <p className="pb-body" role="status">
              {message}
            </p>
            {fallback === null ? null : (
              <div className="kr-field">
                <label className="pb-caption" htmlFor="hub-share-text">
                  Скопируйте результаты вручную
                </label>
                <textarea
                  id="hub-share-text"
                  className="kr-input kr-input--area"
                  readOnly
                  rows={4}
                  value={fallback}
                />
              </div>
            )}
          </div>
          <p className="pb-body">
            <Link className="kr-link" to="/inspirations">
              Игры других авторов, которые меня вдохновляют
            </Link>
          </p>
          <p className="pb-body">
            <Link className="kr-link" to="/devlog">
              Что нового: изменения в играх по дням
            </Link>
          </p>
        </main>
        <footer className="kr-hub__foot pb-body">
          <span>Сделал</span>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/me/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Амаль Имангулов<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href="https://t.me/researchfromt"
            target="_blank"
            rel="noopener noreferrer"
          >
            Татьяна Придченко<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href="https://github.com/ImangulovA"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/privacy/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Конфиденциальность<span className="sr-only"> (в новой вкладке)</span>
          </a>
          <AnalyticsSwitch />
        </footer>
      </div>
    </div>
  );
}

/**
 * Footer switch for usage statistics (PostHog) in this browser, as the privacy page promises.
 *
 * @returns The button.
 */
function AnalyticsSwitch(): ReactElement {
  const [off, setOff] = useState(analyticsOff);
  return (
    <button
      type="button"
      className="kr-link kr-link--button"
      aria-pressed={off}
      onClick={() => {
        setAnalyticsOff(!off);
        setOff(!off);
      }}
    >
      {off ? "Статистика выключена, включить" : "Не собирать статистику"}
    </button>
  );
}
