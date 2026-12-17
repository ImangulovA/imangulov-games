import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { GamePage } from "@/components/games/GamePage";
import { Loader } from "@/components/games/Loader";
import { useTakenDays } from "@/hooks/use-taken-days";
import { dayIndexSince } from "@/lib/game/calendar";
import { loadProgress } from "@/lib/games/progress";
import type { Progress } from "@/lib/games/progress";
import { formatPlayTime } from "@/lib/game/timer";
import { useGameLang } from "@/hooks/use-lang";
import { hubGame } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";
import type { LegacyRecord } from "@/lib/legacy/storage";
import { readLegacyDays } from "@/lib/legacy/storage";
import { computeGameStats } from "@/lib/results/game-stats";
import type { GameStats } from "@/lib/results/game-stats";
import { RESULTS_GAMES } from "@/lib/results/games";
import type { ResultsGame } from "@/lib/results/games";
import { fetchDayCounts } from "@/lib/results/stats-events";
import type { DayCounts } from "@/lib/results/stats-events";

const PERCENT = 100;
const TENTHS = 10;

interface StatsWords {
  lang: string;
  title: string;
  back: string;
  loading: string;
  empty: string;
  finished: string;
  rate: string;
  streak: string;
  maxStreak: string;
  avgTime: string;
  bestTime: string;
  avgScore: string;
  bestScore: string;
  byDay: string;
  global: (counts: Readonly<DayCounts>) => string;
}

const WORDS = new Map<string, StatsWords>([
  [
    "ru",
    {
      avgScore: "средний счёт",
      avgTime: "среднее время",
      back: "Сегодняшний день",
      bestScore: "лучший счёт",
      bestTime: "лучшее время",
      byDay: "По дням",
      empty: "Сыграйте хотя бы один день, и здесь появится ваша статистика.",
      finished: "дней пройдено",
      global: (counts) => `всего: ${String(counts.started)} начали · ${String(counts.finished)} завершили`,
      lang: "ru",
      loading: "Загрузка…",
      maxStreak: "рекорд серии",
      rate: "завершаемость",
      streak: "серия",
      title: "Статистика",
    },
  ],
  [
    "en",
    {
      avgScore: "avg score",
      avgTime: "avg time",
      back: "Today's puzzle",
      bestScore: "best score",
      bestTime: "best time",
      byDay: "By day",
      empty: "Play at least one day and your stats will show up here.",
      finished: "days solved",
      global: (counts) => `all: ${String(counts.started)} started · ${String(counts.finished)} finished`,
      lang: "en",
      loading: "Loading…",
      maxStreak: "best streak",
      rate: "completion",
      streak: "streak",
      title: "Statistics",
    },
  ],
]);

function Figure(props: { value: string; label: string }): ReactElement {
  return (
    <div className="kr-stat">
      <dt className="pb-caption pb-muted">{props.label}</dt>
      <dd>{props.value}</dd>
    </div>
  );
}

interface BodyProps {
  game: HubGame;
  spec: ResultsGame;
  stats: GameStats;
  words: StatsWords;
}

function StatsBody(props: BodyProps): ReactElement {
  const { game, spec, stats, words } = props;
  const days = stats.days.map((day) => day.idx);
  const counts = useQuery({
    enabled: spec.stats !== null && days.length > 0,
    queryFn: () => (spec.stats === null ? new Map<number, DayCounts>() : fetchDayCounts(spec.stats, days)),
    queryKey: ["game-day-counts", game.id, days.join(",")],
  });
  const figures = [
    { label: words.finished, value: String(stats.finished) },
    { label: words.rate, value: `${String(Math.round(stats.finishRate * PERCENT))}%` },
    { label: words.streak, value: String(stats.currentStreak) },
    { label: words.maxStreak, value: String(stats.maxStreak) },
    { label: words.avgTime, value: formatPlayTime(stats.avgMs) },
    { label: words.bestTime, value: formatPlayTime(stats.bestMs) },
    ...(stats.avgScore === null || stats.bestScore === null
      ? []
      : [
          { label: words.avgScore, value: spec.formatScore(Math.round(stats.avgScore * TENTHS) / TENTHS) },
          { label: words.bestScore, value: spec.formatScore(stats.bestScore) },
        ]),
  ];
  return (
    <>
      <dl className="kr-stats kr-stats--wide">
        {figures.map((figure) => (
          <Figure key={figure.label} value={figure.value} label={figure.label} />
        ))}
      </dl>
      <h2 className="kr-card__title">{words.byDay}</h2>
      <ul className="kr-rows">
        {stats.days.toReversed().map((day) => {
          const global = counts.data?.get(day.idx);
          return (
            <li key={day.idx}>
              {game.route === null ? null : (
                <Link className="kr-rowlink pb-body" to={game.route} search={{ day: day.idx }}>
                  <span>#{day.idx}</span>
                  <span>{formatPlayTime(day.ms)}</span>
                  {global === undefined ? null : <span className="pb-muted">{words.global(global)}</span>}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Props of {@link GameStatsPage}. */
export interface GameStatsPageProps {
  /** Hub id of the game. */
  game: string;
}

/**
 * A player's stats in a game other than Которыб, port of the originals' `routes/stats/+page.svelte`: tiles, then the
 * finished days newest first with the stats Worker's counts where the game has one.
 *
 * @param props - The game.
 * @returns The page.
 */
export function GameStatsPage(props: GameStatsPageProps): ReactElement {
  const game = hubGame(props.game);
  const spec = RESULTS_GAMES.get(game.id);
  const words = WORDS.get(useGameLang(game.id));
  const [saved, setSaved] = useState<{ records: ReadonlyMap<number, LegacyRecord>; progress: Progress } | null>(
    null,
  );
  useEffect(() => {
    if (spec !== undefined) {
      setSaved({
        progress: loadProgress(),
        records: readLegacyDays([spec.legacyId]).get(spec.legacyId) ?? new Map<number, LegacyRecord>(),
      });
    }
  }, [spec]);
  const taken = useTakenDays(game.id, saved?.progress ?? null);
  const stats: GameStats | null =
    saved === null || spec === undefined
      ? null
      : computeGameStats(saved.records, spec, game.anchor, dayIndexSince(game.anchor, Date.now()), taken);
  if (spec === undefined || words === undefined) {
    throw new Error(`No stats for ${game.id}`);
  }
  let body: ReactElement = <Loader label={words.loading} />;
  if (stats !== null) {
    body =
      stats.started === 0 ? (
        <p className="pb-body pb-muted">{words.empty}</p>
      ) : (
        <StatsBody game={game} spec={spec} stats={stats} words={words} />
      );
  }
  return (
    <GamePage game={game} lang={words.lang} title={words.title} back={words.back}>
      {body}
    </GamePage>
  );
}
