import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import { hubGame, localGame } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";
import { readLegacyDays } from "@/lib/legacy/storage";
import type { LegacyRecord } from "@/lib/legacy/storage";
import { computeStreak, doneDayOf } from "@/lib/legacy/streak";
import type { Lang } from "@/lib/lang";
import { blobOf, RESULTS_GAMES } from "@/lib/results/games";

import { PROFILE_GAMES } from "./profile-stats";

/**
 * The player's own statistics on the «Статистика» page, from the days kept in this browser (which the account sync
 * fills from the server). Port of the old personal cabinet (`ImangulovA.github.io/account/index.html`: `collect`,
 * `gameStats`, `overall`, `renderHeat`, `statsTable`).
 */

/** Day 0 of the axis all games share for the overall streak (any fixed date works). */
const SHARED_AXIS: Anchor = { day: 1, month: 0, year: 2026 };
/** Weeks in the activity map. */
export const HEAT_WEEKS = 16;
const DAYS_IN_WEEK = 7;
const MIDDLE = 2;

/** One started day of one game. */
export interface PlayedDay {
  /** Hub game id. */
  game: string;
  /** Day index in the game. */
  idx: number;
  /** When it was played: finish, else start, else last write, else the puzzle's own date. */
  when: number;
  /** Last change. */
  last: number;
  finished: boolean;
  solved: boolean;
  /** Play time of a solved day, 0 when unknown. */
  ms: number;
  /** Day index of the finish date in the game, or null. */
  doneIdx: number | null;
  /** The puzzle's date on the shared axis. */
  sharedIdx: number;
  /** The finish date on the shared axis, or null. */
  sharedDone: number | null;
}

/**
 * Reads Которыб's own record shape (`done`, `results`) as a regular one.
 *
 * @param record - Stored record.
 * @returns Record with `started` and `finished`.
 */
function kotorybRecord(record: Readonly<LegacyRecord>): LegacyRecord {
  const results = Array.isArray(record["results"]) ? record["results"] : [];
  const done = record["done"] === true || record.finished === true;
  return {
    ...record,
    finished: done,
    started: record.started === true || done || results.some((result) => result !== null),
  };
}

function solvedOf(game: string, record: Readonly<LegacyRecord>): boolean {
  if (record.finished !== true) {
    return false;
  }
  const spec = RESULTS_GAMES.get(game);
  const blob = blobOf(record.result);
  // Same rule as the results tables; Кругозор and Которыб days are always solved.
  if (spec === undefined || blob === null || game === "krugozor") {
    return true;
  }
  return spec.outcomeOf(blob) === "solved";
}

/**
 * Collects every started day of every game in this browser.
 *
 * @returns The days.
 */
export function collectPlayed(): Array<PlayedDay> {
  const stored = readLegacyDays(PROFILE_GAMES.map((game) => game.legacyId));
  const out: Array<PlayedDay> = [];
  for (const game of PROFILE_GAMES) {
    const { anchor } = hubGame(game.id);
    for (const [idx, raw] of stored.get(game.legacyId) ?? []) {
      const record = game.id === "kotoryb" ? kotorybRecord(raw) : raw;
      if (record.started !== true) {
        continue;
      }
      const puzzleDate = dateSince(anchor, idx).getTime();
      const doneIdx = doneDayOf(record, idx, anchor);
      const finishedAt = record.finishedAt ?? null;
      const solved = solvedOf(game.id, record);
      out.push({
        doneIdx,
        finished: record.finished === true,
        game: game.id,
        idx,
        last: record.updatedAt ?? finishedAt ?? record.startedAt ?? puzzleDate,
        ms: solved && game.id !== "kotoryb" ? (record.elapsedMs ?? 0) : 0,
        sharedDone:
          doneIdx === null
            ? null
            : dayIndexSince(SHARED_AXIS, finishedAt ?? puzzleDate),
        sharedIdx: dayIndexSince(SHARED_AXIS, puzzleDate),
        solved,
        when: finishedAt ?? record.startedAt ?? record.updatedAt ?? puzzleDate,
      });
    }
  }
  return out;
}

function localDayKey(ms: number): string {
  const date = new Date(ms);
  return `${String(date.getFullYear())}-${String(date.getMonth())}-${String(date.getDate())}`;
}

/** The summary tiles. */
export interface Overall {
  /** Days played, all games. */
  played: number;
  /** Calendar days with any game. */
  days: number;
  /** Current streak on the shared axis: a date counts when any game's puzzle of it was finished on it or next day. */
  current: number;
  max: number;
}

/**
 * Computes the summary tiles.
 *
 * @param days - Played days.
 * @param now - Current time.
 * @returns The numbers.
 */
export function overallStats(days: ReadonlyArray<PlayedDay>, now: number): Overall {
  const streak = computeStreak(
    days.flatMap((day) => (day.sharedDone === null ? [] : [{ doneIdx: day.sharedDone, idx: day.sharedIdx }])),
    dayIndexSince(SHARED_AXIS, now),
  );
  return {
    current: streak.current,
    days: new Set(days.map((day) => localDayKey(day.when))).size,
    max: streak.max,
    played: days.length,
  };
}

/** One cell of the activity map. */
export interface HeatCell {
  date: Date;
  count: number;
  /** 0..4: none, 1, 2, 3-4, 5 and more. */
  level: number;
  future: boolean;
  today: boolean;
}

/** The activity map: weeks of Monday..Sunday cells, oldest first, and month captions. */
export interface Heatmap {
  weeks: Array<Array<HeatCell>>;
  /** Week column and month name, at most one caption per three columns. */
  months: Array<{ column: number; label: string }>;
  total: number;
}

function levelOf(count: number): number {
  if (count <= MIDDLE) {
    return count;
  }
  return count <= MIDDLE * 2 ? MIDDLE + 1 : MIDDLE * 2;
}

/**
 * Builds the activity map of the last {@link HEAT_WEEKS} weeks, this week last.
 *
 * @param days - Played days.
 * @param now - Current time.
 * @param lang - Language of the interface, for the month names.
 * @returns The map.
 */
export function heatmap(days: ReadonlyArray<PlayedDay>, now: number, lang: Lang = "ru"): Heatmap {
  const counts = new Map<string, number>();
  for (const day of days) {
    const key = localDayKey(day.when);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const current = new Date(now);
  const today = new Date(current.getFullYear(), current.getMonth(), current.getDate());
  const weekday = (today.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
  const firstDate = today.getDate() - weekday - (HEAT_WEEKS - 1) * DAYS_IN_WEEK;
  const month = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "ru-RU", { month: "short" });
  const weeks: Array<Array<HeatCell>> = [];
  const firsts: Array<{ column: number; label: string }> = [];
  let total = 0;
  for (let column = 0; column < HEAT_WEEKS; column += 1) {
    const week: Array<HeatCell> = [];
    for (let row = 0; row < DAYS_IN_WEEK; row += 1) {
      const date = new Date(today.getFullYear(), today.getMonth(), firstDate + column * DAYS_IN_WEEK + row);
      if (date.getDate() === 1 || (column === 0 && row === 0)) {
        firsts.push({ column, label: month.format(date).replace(".", "") });
      }
      const future = date.getTime() > today.getTime();
      const count = future ? 0 : (counts.get(localDayKey(date.getTime())) ?? 0);
      total += count;
      week.push({ count, date, future, level: levelOf(count), today: date.getTime() === today.getTime() });
    }
    weeks.push(week);
  }
  // A caption needs three columns; the first column's own month only stays when the next 1st is that far.
  const months: Array<{ column: number; label: string }> = [];
  let lastCaption = -HEAT_WEEKS;
  for (const [position, first] of firsts.entries()) {
    const next = firsts[position + 1]?.column ?? HEAT_WEEKS;
    const isStart = position === 0 && first.column === 0;
    if ((!isStart || next >= MIDDLE + 1) && first.column - lastCaption >= MIDDLE + 1) {
      months.push(first);
      lastCaption = first.column;
    }
  }
  return { months, total, weeks };
}

/** One row of «Мои игры». */
export interface MyGameRow {
  game: HubGame;
  played: number;
  finished: number;
  solved: number;
  /** Median time of the solved days with a time, or null. */
  medianMs: number | null;
  current: number;
  max: number;
  /** Last change of any day, 0 when never played. */
  last: number;
}

function median(values: ReadonlyArray<number>): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = values.toSorted((first, second) => first - second);
  const half = Math.floor(sorted.length / MIDDLE);
  return sorted.length % MIDDLE === 1
    ? (sorted[half] ?? null)
    : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / MIDDLE;
}

/**
 * Computes the per-game rows, most recently played first; games never played come last.
 *
 * @param days - Played days.
 * @param now - Current time.
 * @returns The rows of every game.
 */
export function gameRows(days: ReadonlyArray<PlayedDay>, now: number): Array<MyGameRow> {
  return PROFILE_GAMES.map((profileGame) => {
    const game = hubGame(profileGame.id);
    const mine = days.filter((day) => day.game === game.id);
    const streak = computeStreak(
      mine.flatMap((day) => (day.doneIdx === null ? [] : [{ doneIdx: day.doneIdx, idx: day.idx }])),
      dayIndexSince(game.anchor, now),
    );
    return {
      current: streak.current,
      finished: mine.filter((day) => day.finished).length,
      game,
      last: mine.reduce((latest, day) => Math.max(latest, day.last), 0),
      max: streak.max,
      medianMs: median(mine.flatMap((day) => (day.solved && day.ms > 0 ? [day.ms] : []))),
      played: mine.length,
      solved: mine.filter((day) => day.solved).length,
    };
  }).toSorted((first, second) => second.last - first.last);
}

/**
 * Names of the games played most, for the invite text.
 *
 * @param days - Played days.
 * @param limit - How many.
 * @param lang - Language of the interface.
 * @returns Game names, most played first.
 */
export function topGames(days: ReadonlyArray<PlayedDay>, limit = 3, lang: Lang = "ru"): Array<string> {
  const counts = new Map<string, number>();
  for (const day of days) {
    counts.set(day.game, (counts.get(day.game) ?? 0) + 1);
  }
  return [...counts]
    .toSorted((first, second) => second[1] - first[1])
    .slice(0, limit)
    .map(([id]) => localGame(hubGame(id), lang).name);
}
