import { z } from "zod";

import type { LegacyRecord } from "@/lib/legacy/storage";
import { formatPlayTime } from "@/lib/game/timer";
import { penaltySeconds } from "@/lib/games/board-help";

import type { DayResult, ResultRow } from "./client";

/**
 * What the daily table and the stats Workers need from each game other than Которыб. Ported from each original's
 * `app/src/lib/game/index.js` (`GAME.id`, `statsId`, `scoreOf`, `outcomeOf`, `resultCols`, `scoreLabel`, `fmtScore`)
 * and `app/src/lib/config.js` (`STATS_API`). The server ranks by `RANK` in games-accounts `src/results.js`.
 */
export interface ResultsGame {
  /** `GAME.id` of the original: the table's game key and the localStorage namespace. */
  legacyId: string;
  /** Table language: the English anagram keeps English captions, as the original. */
  lang: "ru" | "en";
  /** Caption of the score column, or null when the table shows no score (time only). */
  scoreLabel: string | null;
  /** Score by the original `GAME.scoreOf`, from the original result blob. */
  scoreOf: (result: Readonly<Blob>) => number | null;
  /** How the score is printed (`GAME.fmtScore`). */
  formatScore: (score: number) => string;
  /** Extra table columns (`GAME.resultCols`). */
  colsOf: (result: Readonly<Blob>) => Record<string, string> | null;
  /** How a value of an extra column is printed; as stored when absent. */
  formatCol?: (key: string, value: string) => string;
  /** Extra columns still posted and stored but not shown in the table. */
  hiddenCols?: ReadonlyArray<string>;
  /** Whether a finished day counts as solved (`GAME.outcomeOf`, default: given up or lost is `gave_up`). */
  outcomeOf: (result: Readonly<Blob>) => DayResult["outcome"];
  /** The game's own stats Worker and its game key, or null when the original has none (`STATS_API` ''). */
  stats: { api: string; game: string } | null;
  /** Whether the game has no timer, so the table shows no time column (games-accounts `RANK` `time: false`). */
  untimed?: boolean;
  /** Time the day's hints cost, added to the play time in the score; the end screen shows it. */
  penaltyMs?: (result: Readonly<Blob>) => number;
  /** English captions of the score and the columns, by their Russian caption, for the English pages. */
  captionsEn?: Readonly<Record<string, string>>;
}

const blobSchema = z.looseObject({
  checks: z.number().optional(),
  correct: z.number().optional(),
  flights: z.number().optional(),
  gaveUp: z.boolean().optional(),
  hearts: z.number().optional(),
  hints: z.number().optional(),
  hintsUsed: z.array(z.number()).optional(),
  marks: z.string().optional(),
  ms: z.number().nullable().optional(),
  opens: z.number().optional(),
  orbs: z.number().optional(),
  order: z.array(z.number()).optional(),
  per: z.array(z.number()).optional(),
  reveals: z.object({ letters: z.number(), words: z.number() }).optional(),
  score: z.number().optional(),
  won: z.boolean().optional(),
});
/** The fields of an original result blob the table reads. */
type Blob = z.infer<typeof blobSchema>;

/** Hidden acrostic column: clue indices in the order the player opened them, comma-separated. */
export const CLUE_ORDER_COL = "Порядок";

const ANAGRAM_STATS = "https://anagram-stats.ru-catfishing.workers.dev";
const LETTER_PENALTY_S = 30;
const WORD_PENALTY_S = 90;
/** Acrostic of this app: one hint is one letter opened, +1 minute to «Итог» (owner, 2026-12-14). */
const HINT_PENALTY_S = 60;

function acrosticHints(result: Readonly<Blob>): number {
  const reveals = result.reveals ?? { letters: 0, words: 0 };
  return result.hints ?? reveals.letters + reveals.words;
}
const SECOND = 1000;
const BATTLESHIPS_MAX = 50;

/**
 * Кругозор table columns the server also ranks by (games-accounts `RANK['krugozor-ru'].ties`): after orbs, more
 * hearts kept, then more right answers, then less time. Keep the captions in sync with the server.
 */
export const KRUGOZOR_TIES = { correct: "Верно", hearts: "Сердца" } as const;

function krugozorCols(result: Readonly<Blob>): Record<string, string> | null {
  if (result.per === undefined) {
    return null;
  }
  const cols = new Map([["Викторины", result.per.join("·")]]);
  if (result.hearts !== undefined) {
    cols.set(KRUGOZOR_TIES.hearts, String(result.hearts));
  }
  if (result.correct !== undefined) {
    cols.set(KRUGOZOR_TIES.correct, String(result.correct));
  }
  return Object.fromEntries(cols);
}

const defaultOutcome = (result: Readonly<Blob>): DayResult["outcome"] =>
  result.gaveUp === true || result.won === false ? "gave_up" : "solved";
const trimmed = (score: number): string =>
  Number.isInteger(score) ? String(score) : score.toFixed(1);
const marksCol = (caption: string) => (result: Readonly<Blob>) =>
  result.marks === undefined || result.marks === "" ? null : { [caption]: result.marks };
const pointsOf = (result: Readonly<Blob>): number | null => result.score ?? null;

/** Column of the logic boards' hints: checks + opened cells, «0» without hints. */
export const BOARD_HINTS_COL = "Подсказки";

/**
 * A logic board (akari, kakuro, nurikabe, star-battle, troix): «Итог» is the play time plus the hints' cost
 * (`src/lib/games/board-help.ts`: 1 min a check, 3 min an opened cell), stored negated so that higher is better, as
 * the acrostic's; the server ranks by it (games-accounts `RANK`). Results posted before hints have no score; the server
 * counts their time as their total.
 *
 * @param legacyId - The table's game key.
 * @returns The game's results.
 */
const board = (legacyId: string): ResultsGame => ({
  captionsEn: { [BOARD_HINTS_COL]: "Hints", Итог: "Total" },
  colsOf: (result: Readonly<Blob>) => {
    const checks = result.checks ?? 0;
    const opens = result.opens ?? 0;
    return { [BOARD_HINTS_COL]: checks + opens === 0 ? "0" : `${String(checks)}+${String(opens)}` };
  },
  formatScore: (score: number) => formatPlayTime(-score * SECOND),
  lang: "ru",
  legacyId,
  outcomeOf: defaultOutcome,
  penaltyMs: (result: Readonly<Blob>) => penaltySeconds(result.checks ?? 0, result.opens ?? 0) * SECOND,
  scoreLabel: "Итог",
  scoreOf: (result: Readonly<Blob>) =>
    result.ms === undefined || result.ms === null
      ? null
      : -(Math.round(result.ms / SECOND) + penaltySeconds(result.checks ?? 0, result.opens ?? 0)),
  stats: null,
});

const anagram = (legacyId: string, lang: "ru" | "en", statsGame: string): ResultsGame => ({
  colsOf: marksCol(lang === "en" ? "Hints" : "Подсказки"),
  formatScore: trimmed,
  lang,
  legacyId,
  outcomeOf: defaultOutcome,
  scoreLabel: lang === "en" ? "Points" : "Очки",
  scoreOf: pointsOf,
  stats: { api: ANAGRAM_STATS, game: statsGame },
});

/** Results of each game, by game id in this app (`src/lib/hub/games.ts`). */
export const RESULTS_GAMES: ReadonlyMap<string, ResultsGame> = new Map(
  Object.entries({
    akrosstih: {
      colsOf: (result: Readonly<Blob>) => {
        const hints = String(acrosticHints(result));
        return result.order === undefined || result.order.length === 0
          ? { Подсказки: hints }
          : { [CLUE_ORDER_COL]: result.order.join(","), Подсказки: hints };
      },
      formatCol: (key: string, value: string) => {
        // Rows posted before 2026-12-14 carry "letters+words" of the original's hidden helpers.
        const old = /^(\d+)\+(\d+)$/u.exec(value);
        return key === "Подсказки" && old !== null
          ? String(Number(old[1]) + Number(old[2]))
          : value;
      },
      formatScore: (score: number) => formatPlayTime(-score * SECOND),
      hiddenCols: [CLUE_ORDER_COL],
      lang: "ru",
      legacyId: "acrostic-ru",
      outcomeOf: defaultOutcome,
      scoreLabel: "Итог",
      scoreOf: (result: Readonly<Blob>) => {
        if (result.gaveUp === true || result.ms === undefined || result.ms === null) {
          return null;
        }
        if (result.hints !== undefined) {
          return -(Math.round(result.ms / SECOND) + HINT_PENALTY_S * result.hints);
        }
        // Results of the original app: its hidden helpers cost 30 s a letter, 90 s a word.
        const reveals = result.reveals ?? { letters: 0, words: 0 };
        return -(
          Math.round(result.ms / SECOND) +
          LETTER_PENALTY_S * reveals.letters +
          WORD_PENALTY_S * reveals.words
        );
      },
      stats: null,
    },
    akari: board("akari"),
    "anagram-daily": anagram("anagram", "en", "anagram-daily"),
    anagramma: anagram("ruanagram", "ru", "ru-anagram-daily"),
    battleships: {
      colsOf: (result: Readonly<Blob>) => ({ Hints: String((result.hintsUsed ?? []).length) }),
      formatScore: String,
      // Owner, 2026-12-14: the table shows no Score and no Hints; both are still posted and rank the rows.
      hiddenCols: ["Hints"],
      lang: "ru",
      legacyId: "battleships",
      outcomeOf: defaultOutcome,
      scoreLabel: null,
      scoreOf: (result: Readonly<Blob>) => {
        if (result.won !== true) {
          return null;
        }
        const penalty = (result.hintsUsed ?? []).reduce((sum, level) => sum + level * level, 0);
        return Math.max(0, BATTLESHIPS_MAX - penalty);
      },
      stats: { api: "https://battleships-stats.ru-catfishing.workers.dev", game: "battleships" },
    },
    krugozor: {
      colsOf: krugozorCols,
      formatScore: String,
      lang: "ru",
      legacyId: "krugozor-ru",
      outcomeOf: () => "solved",
      scoreLabel: "Орбы",
      scoreOf: (result: Readonly<Blob>) => result.orbs ?? null,
      stats: null,
    },
    "kuda-letim": {
      colsOf: (result: Readonly<Blob>) => ({ Подсказки: String(result.hints ?? 0) }),
      formatScore: (score: number) => String(-score),
      lang: "ru",
      legacyId: "worldplay-ru",
      outcomeOf: defaultOutcome,
      scoreLabel: "Перелёты",
      scoreOf: (result: Readonly<Blob>) =>
        result.won === true && result.flights !== undefined ? -result.flights : null,
      stats: null,
    },
    nurikabe: board("nurikabe"),
    kakuro: board("kakuro"),
    "train-tracks": {
      colsOf: () => null,
      formatScore: String,
      lang: "ru",
      legacyId: "train-tracks",
      outcomeOf: defaultOutcome,
      scoreLabel: null,
      scoreOf: () => null,
      stats: { api: "https://train-tracks-stats.ru-catfishing.workers.dev", game: "train-tracks" },
    },
    troix: board("troix"),
    // The logic boards (akari, kakuro, nurikabe, troix, star-battle): time plus hints, record from
    // `src/lib/legacy/logic-boards.ts`.
    "star-battle": board("star-battle"),
  } satisfies Record<string, ResultsGame>),
);

/**
 * Reads the fields the table needs from an original result blob.
 *
 * @param result - The blob, as stored in the original record.
 * @returns The fields, or null when the blob is not an object.
 */
export function blobOf(result: LegacyRecord["result"]): Blob | null {
  const parsed = blobSchema.safeParse(result);
  return parsed.success ? parsed.data : null;
}

/**
 * A finished day as the table takes it, built the way the originals' `platform/results.js` `submitResult` does.
 *
 * @param spec - The game.
 * @param record - The day's original record.
 * @returns The result, or null while the day is not finished.
 */
export function dayResultOf(
  spec: Readonly<ResultsGame>,
  record: Readonly<LegacyRecord> | null,
): DayResult | null {
  if (record?.finished !== true) {
    return null;
  }
  const blob = blobOf(record.result);
  if (blob === null) {
    return null;
  }
  const score = spec.scoreOf(blob);
  return {
    archive: record.live === false,
    cols: spec.colsOf(blob),
    ms: Math.round(record.elapsedMs ?? blob.ms ?? 0),
    outcome: spec.outcomeOf(blob),
    score: score !== null && Number.isFinite(score) ? score : null,
  };
}

/**
 * Time the hints of a finished day cost, as {@link ResultsGame.penaltyMs} counts it: 0 for a game without hints, a day
 * not finished or a day played without them.
 *
 * @param spec - The game.
 * @param record - The day's record.
 * @returns The cost in ms.
 */
export function dayPenaltyMs(spec: Readonly<ResultsGame>, record: Readonly<LegacyRecord> | null): number {
  if (spec.penaltyMs === undefined || record?.finished !== true) {
    return 0;
  }
  const blob = blobOf(record.result);
  return blob === null ? 0 : spec.penaltyMs(blob);
}

/**
 * Names of the extra columns the table shows: every column the rows carry, in order of first use, minus the game's
 * hidden ones.
 *
 * @param spec - The game.
 * @param rows - Rows of the table, the pinned row of the player included.
 * @returns Column names.
 */
export function tableColsOf(
  spec: Readonly<ResultsGame>,
  rows: ReadonlyArray<Pick<ResultRow, "cols">>,
): Array<string> {
  const hidden = new Set(spec.hiddenCols ?? []);
  const keys = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row.cols ?? {})) {
      if (!hidden.has(key)) {
        keys.add(key);
      }
    }
  }
  return [...keys];
}
