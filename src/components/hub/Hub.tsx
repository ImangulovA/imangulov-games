import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";

import { AccountControl } from "@/components/game/AccountControl";
import { FeedbackButton } from "@/components/game/FeedbackButton";
import { SignInPrompt } from "@/components/game/SignInPrompt";
import { Loader } from "@/components/games/Loader";
import { NewsNote } from "@/components/games/NewsNote";
import { LangSwitch } from "@/components/lang/Lang";
import { ThemeSwitch } from "@/components/lang/ThemeSwitch";
import { Button } from "@/design-system/reading-room/Button";
import { useAccount } from "@/hooks/use-account";
import { useLang } from "@/hooks/use-lang";
import { SYNCED_EVENT } from "@/lib/account/sync";
import { usePlayer } from "@/hooks/use-player";
import { analyticsOff, setAnalyticsOff, track } from "@/lib/analytics";
import { newShareId, tagShareLinks } from "@/lib/share-link";
import { currentDay } from "@/lib/game/calendar";
import { computeStats } from "@/lib/game/player";
import { emptyProgress, loadProgress } from "@/lib/games/progress";
import { markNewsSeen, unseenNewsOf } from "@/lib/games/news";
import type { NewsItem } from "@/lib/games/news";
import { withKrillionerDays } from "@/components/games/krillioner/hub-days";
import { gamesOfTag, hubGamesIn, LIVE_SITE, localGame, TAG_WORDS, tagsOf } from "@/lib/hub/games";
import type { GameTag } from "@/lib/hub/games";
import { completedToday, hubShareText } from "@/lib/hub/share";
import type { Lang } from "@/lib/lang";
import { shouldShowSignInPrompt } from "@/lib/onboarding";
import {
  emptyShortlistPrefs,
  loadShortlistPrefs,
  playedDaysOfGame,
  playedEnough,
  saveShortlistPrefs,
  shortlistOf,
  withPicked,
  withToggled,
} from "@/lib/hub/shortlist";
import type { ShortlistPrefs } from "@/lib/hub/shortlist";

import { GameCard } from "./GameCard";
import { SHORTLIST_WORDS, ShortlistDialog, ShortlistToggle } from "./Shortlist";

const DATE_PARTS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  weekday: "long",
  year: "numeric",
};

const WORDS = {
  en: {
    analyticsOff: "Usage statistics are off, turn on",
    analyticsOn: "Do not collect usage statistics",
    allKinds: "All",
    copied: "Results copied.",
    kinds: "Which games to show",
    fullDate: new Intl.DateTimeFormat("en-GB", DATE_PARTS),
    lead: "New puzzles every day.",
    leadGuest:
      "Play without signing up, or create an account to keep your stats and progress on all your devices.",
    loading: "Loading…",
    madeBy: "Made by",
    manual: "Copy the results by hand",
    newTab: " (opens in a new tab)",
    privacy: "Privacy",
    share: "Share",
    skip: "To the games",
    title: "Daily games",
  },
  ru: {
    analyticsOff: "Статистика выключена, включить",
    analyticsOn: "Не собирать статистику",
    allKinds: "Все",
    copied: "Результаты скопированы.",
    kinds: "Какие игры показать",
    fullDate: new Intl.DateTimeFormat("ru-RU", DATE_PARTS),
    lead: "",
    leadGuest: "",
    loading: "Загрузка…",
    madeBy: "Сделал",
    manual: "Скопируйте результаты вручную",
    newTab: " (в новой вкладке)",
    privacy: "Конфиденциальность",
    share: "Поделиться",
    skip: "К играм",
    title: "Игры дня",
  },
};

/** People in the footer: Russian names, and the English spelling of their names. */
const AUTHORS = {
  amal: { en: "Amal Imangulov", ru: "Амаль Имангулов" },
  tatiana: { en: "Tatiana Pridchenko", ru: "Татьяна Придченко" },
};

/**
 * The hub: every daily game as a card, the player's progress and the invitation to sign in.
 *
 * @returns The hub page.
 */
export function Hub(): ReactElement {
  const { player, now, setPlayer } = usePlayer();
  const { lang } = useLang();
  const words = WORDS[lang];
  const english = lang === "en";
  const games = hubGamesIn(lang);
  const account = useAccount();
  // The sign-up invitation is for guests only: hidden until `/api/me` answers, so a signed-in player never sees it flash.
  const guest = account.available === true && account.user === null;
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
    const item = unseenNewsOf(null, lang);
    if (item !== null) {
      markNewsSeen(null);
      // Returning: Которыб days (player) or any other game's days (progress).
      if (player.playedDates.length > 0 || Object.keys(loadProgress().days).length > 0) {
        setNews(item);
      }
    }
  }, [player, newsChecked, lang]);

  useEffect(() => {
    const refresh = (): void => {
      setProgress(withKrillionerDays(loadProgress(), lang));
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
  }, [lang]);
  const today = now === null ? null : currentDay(now);

  // «Мои игры»: only for players who have played some games often enough, and only when that is not every game.
  const [prefs, setPrefs] = useState<ShortlistPrefs>(emptyShortlistPrefs);
  const [moreOpen, setMoreOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  useEffect(() => {
    setPrefs(loadShortlistPrefs());
  }, []);
  const updatePrefs = (next: ShortlistPrefs): void => {
    setPrefs(next);
    saveShortlistPrefs(next);
  };
  const auto =
    player === null ? [] : playedEnough(games, (game) => playedDaysOfGame(game, player, progress));
  const mine = shortlistOf(games, auto, prefs);
  // New games are in «Мои игры» by default, but only a game the player plays (or ticked) makes the list theirs. The
  // button shows even when the list holds every game: the checklist is how a regular player trims it.
  const canShort =
    (auto.length > 0 || prefs.added.some((id) => games.some((game) => game.id === id))) &&
    mine.length > 0;
  const short = canShort && prefs.on;
  // The kind filter shows every game of the kind, whether or not it is in «Мои игры».
  const [pickedTag, setPickedTag] = useState<GameTag | null>(null);
  const kinds = tagsOf(games);
  const tag = pickedTag !== null && kinds.includes(pickedTag) ? pickedTag : null;
  const listed = short && tag === null;
  const shownGames = listed
    ? games.filter((game) => mine.includes(game.id))
    : gamesOfTag(games, tag);
  const otherGames = listed ? games.filter((game) => !mine.includes(game.id)) : [];
  const shortWords = SHORTLIST_WORDS[lang];
  // The heart on each card edits «Мои игры»; it works for signed-in players, the rest get the invitation to sign up.
  const toggleMine = (id: string): (() => void) | undefined =>
    account.user === null
      ? undefined
      : (): void => {
          updatePrefs(withToggled(prefs, games, auto, id));
        };

  const completed =
    player === null || now === null ? [] : completedToday(player, progress, now, lang);

  const share = async (): Promise<void> => {
    if (player === null || now === null) {
      return;
    }
    const shareId = newShareId();
    const text = tagShareLinks(
      hubShareText(completedToday(player, withKrillionerDays(loadProgress(), lang), now, lang)),
      shareId,
    );
    if (text === "") {
      return;
    }
    track("result_shared", { kind: "hub", share_id: shareId });
    try {
      await navigator.clipboard.writeText(text);
      setMessage(words.copied);
    } catch {
      setFallback(text);
    }
  };

  return (
    <div className="pb-root" lang={lang}>
      <div className="kr-hub">
        <a className="kr-skip" href="#main">
          {words.skip}
        </a>
        <header className="kr-hub__top">
          <div className="kr-answer">
            <h1 className="pb-title">{words.title}</h1>
            <p className="pb-body pb-muted">
              {now === null ? "\u00A0" : words.fullDate.format(now)}
            </p>
          </div>
          <div className="kr-hub__actions">
            <FeedbackButton />
            {ready && canShort ? (
              <ShortlistToggle
                lang={lang}
                on={prefs.on}
                onToggle={() => {
                  track("game_filter_changed", {
                    filter: prefs.on ? "all" : "mine",
                    via: "toggle",
                  });
                  updatePrefs({ ...prefs, on: !prefs.on });
                  setMoreOpen(false);
                }}
              />
            ) : null}
            <ThemeSwitch />
            <LangSwitch />
            <AccountControl open={accountOpen} onOpenChange={setAccountOpen} />
          </div>
        </header>
        <main id="main" className="kr-hub__main" tabIndex={-1}>
          {news === null ? null : (
            <NewsNote
              item={news}
              lang={lang}
              dismissLabel={english ? "Hide" : "Скрыть"}
              onDismiss={() => {
                setNews(null);
              }}
            />
          )}
          {english ? (
            <p className="pb-body kr-lead">
              {words.lead}
              {guest ? ` ${words.leadGuest}` : null}
            </p>
          ) : (
            <p className="pb-body kr-lead">
              Новые головоломки каждый день!
              {guest ? (
                <>
                  {"\u00A0"}
                  <br />
                  Играйте без регистрации или создайте аккаунт, чтобы отслеживать статистику и
                  сохранять прогресс на всех устройствах.
                </>
              ) : null}
            </p>
          )}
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
            <>
              {kinds.length > 1 ? (
                <div className="pb-chip-group" role="group" aria-label={words.kinds}>
                  {[null, ...kinds].map((kind) => (
                    <button
                      key={kind ?? "all"}
                      type="button"
                      className="pb-chip kr-chip-filter"
                      aria-pressed={tag === kind}
                      onClick={() => {
                        track("game_filter_changed", { filter: kind ?? "all", via: "kind" });
                        setPickedTag(kind);
                        setMoreOpen(false);
                      }}
                    >
                      {kind === null ? words.allKinds : TAG_WORDS[lang][kind].group}
                    </button>
                  ))}
                </div>
              ) : null}
              <ul className="kr-hub__grid">
                {shownGames.map((game, index) => (
                  <GameCard
                    key={game.id}
                    position={index + 1}
                    view={tag ?? (listed ? "mine" : "all")}
                    game={localGame(game, lang)}
                    lang={lang}
                    player={player}
                    progress={progress}
                    stats={computeStats(player, today)}
                    now={now}
                    mine={mine.includes(game.id)}
                    onToggleMine={toggleMine(game.id)}
                  />
                ))}
              </ul>
              {listed ? (
                <>
                  {moreOpen && otherGames.length > 0 ? (
                    <section id="hub-more" className="kr-stack" aria-labelledby="hub-more-title">
                      <h2 id="hub-more-title" className="pb-body kr-hub__others">
                        {shortWords.others}
                      </h2>
                      <ul className="kr-hub__grid">
                        {otherGames.map((game, index) => (
                          <GameCard
                            key={game.id}
                            position={shownGames.length + index + 1}
                            view="more"
                            game={localGame(game, lang)}
                            lang={lang}
                            player={player}
                            progress={progress}
                            stats={computeStats(player, today)}
                            now={now}
                            mine={mine.includes(game.id)}
                            onToggleMine={toggleMine(game.id)}
                          />
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  <div className="kr-row">
                    {otherGames.length === 0 ? null : (
                      <Button
                        variant="secondary"
                        className="kr-solid"
                        aria-expanded={moreOpen}
                        aria-controls="hub-more"
                        onClick={() => {
                          if (!moreOpen) {
                            track("more_games_opened", { hidden: otherGames.length });
                          }
                          setMoreOpen(!moreOpen);
                        }}
                      >
                        {moreOpen ? shortWords.fewer : shortWords.more}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      onClick={() => {
                        track("my_games_opened", { from: "hub", picked: mine.length });
                        setEditOpen(true);
                      }}
                    >
                      {shortWords.edit}
                    </Button>
                  </div>
                </>
              ) : null}
              <ShortlistDialog
                lang={lang}
                open={editOpen}
                games={games.map((game) => localGame(game, lang))}
                picked={mine}
                onClose={() => {
                  setEditOpen(false);
                }}
                onSave={(picked) => {
                  track("my_games_saved", {
                    count: picked.length,
                    from: "hub",
                    games: [...picked].toSorted().join(","),
                    total: games.length,
                  });
                  updatePrefs({ ...withPicked(prefs, games, auto, picked), on: true });
                  setEditOpen(false);
                }}
              />
            </>
          ) : (
            <Loader label={words.loading} />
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
                {words.share}
              </Button>
            </div>
            <p className="pb-body" role="status">
              {message}
            </p>
            {fallback === null ? null : (
              <div className="kr-field">
                <label className="pb-caption" htmlFor="hub-share-text">
                  {words.manual}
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
          {english ? null : (
            <p className="pb-body">
              <Link className="kr-link" to="/inspirations">
                Игры других авторов, которые меня вдохновляют
              </Link>
            </p>
          )}
          {english ? null : (
            <p className="pb-body">
              <Link className="kr-link" to="/retired">
                Архив игр, которые я больше не поддерживаю
              </Link>
            </p>
          )}
          <p className="pb-body">
            <Link className="kr-link" to="/devlog">
              {english ? "What's new: changes day by day" : "Что нового: изменения в играх по дням"}
            </Link>
          </p>
        </main>
        <footer className="kr-hub__foot pb-body">
          <span>{words.madeBy}</span>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/me/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {AUTHORS.amal[lang]}
            <span className="sr-only">{words.newTab}</span>
          </a>
          <a
            className="kr-link"
            href="https://t.me/researchfromt"
            target="_blank"
            rel="noopener noreferrer"
          >
            {AUTHORS.tatiana[lang]}
            <span className="sr-only">{words.newTab}</span>
          </a>
          <a
            className="kr-link"
            href="https://github.com/ImangulovA"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub<span className="sr-only">{words.newTab}</span>
          </a>
          <a
            className="kr-link"
            href={`${LIVE_SITE}/privacy/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {words.privacy}
            <span className="sr-only">{words.newTab}</span>
          </a>
          <AnalyticsSwitch lang={lang} />
        </footer>
      </div>
    </div>
  );
}

/**
 * Footer switch for usage statistics (PostHog) in this browser, as the privacy page promises.
 *
 * @param props - Language of the button.
 * @param props.lang - Language.
 * @returns The button.
 */
function AnalyticsSwitch(props: { lang: Lang }): ReactElement {
  const words = WORDS[props.lang];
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
      {off ? words.analyticsOff : words.analyticsOn}
    </button>
  );
}
