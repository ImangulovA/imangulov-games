/**
 * Rules of «Кто хочет стать криллионером?»: the day file, answer matching, steps, money and the share text.
 * Source of the rules: `rare-answer-game/docs/DESIGN.md` §§ 2, 3.2, 3.4, 3.6, 5.1 and `docs/BUILD_SPEC.md` §§ 1-3.
 */

import { z } from "zod";

import { dateSince, dayIndexSince } from "@/lib/game/calendar";
import type { Anchor } from "@/lib/game/calendar";
import type { Lang } from "@/lib/lang";
import type { DayResult } from "@/lib/results/client";

/** Game id: namespaces localStorage keys and the judge's rows; never changes. */
export const KRILLIONER_ID = "krillioner";
/** Name of the game. */
export const KRILLIONER_NAME = "Кто хочет стать криллионером?";
/** Name of the game in each language (DESIGN § 3.5 item 4). */
export const KRILLIONER_NAMES: Readonly<Record<Lang, string>> = {
  en: "Who Wants to Be a Krillioner?",
  ru: KRILLIONER_NAME,
};
/**
 * Newest day with a built day file (`public/games/krillioner/dayN.json`). Amal 2026-12-21: the game switches days by
 * itself at the player's local midnight, like the other daily games, and stops at this day until more are built.
 */
export const KRILLIONER_LAST_DAY = 19;
/** Day 0 of the game: 20 December 2026 (months count from 0); the archive calendar starts here. */
export const KRILLIONER_ANCHOR: Anchor = { day: 20, month: 11, year: 2026 };
/** Key prefix the first set was saved under while it was called day 1 (2026-12-20); read once as day 0. */
const LEGACY_DAY0_PREFIX = "krillioner_day1_";
/** Path of the game on the site. */
export const KRILLIONER_PATH = "/krillioner";
/** Seconds per prompt. */
export const PROMPT_SECONDS = 30;
/** Longest wait for the judge and pause of the prompt timer meanwhile, ms (Amal 2026-12-22: 15 s, the judge's
 * flash model plus a stronger model on refusals; the Worker answers within 14 s). */
export const JUDGE_MAX_MS = 15_000;
/** Highest step. */
export const TOP_STEP = 15;
/** Money of the rare mode by step 0..15, in roubles (DESIGN § 3.2). */
export const LADDER: ReadonlyArray<number> = [
  0, 100, 200, 300, 500, 1000, 2000, 4000, 8000, 16_000, 32_000, 64_000, 125_000, 250_000, 500_000,
  1_000_000,
];
/** Bank the common mode starts with (DESIGN § 3.6). */
export const COMMON_START = 7_000_000;
/** Loss for a wrong answer or a timeout in the common mode. */
export const MISS_LOSS = 1_000_000;
/**
 * Highest share an answer the judge accepts outside the list can have: step 13, 250 000 (DESIGN § 3.2). Amal 2026-12-20:
 * the judge rates such an answer's rarity 1..3, which the Worker turns into steps 13..15 (250 000 / 500 000 / 1 000 000).
 */
export const NEW_ANSWER_CAP = 0.002;
/**
 * First day of the kind scale (Amal 2026-12-28: «делай для нового дня (29 декабря)»; JUDGE_FIX_PLAN.md § 2.A). From this day
 * a valid answer outside the list wins the million unless the judge flags it as widely known; then 500 000. Days before
 * keep the old steps 13..15, so archive results stay comparable.
 */
export const KIND_SCALE_DAY = 9;
/** The Worker sends share 0.002 for an answer the judge finds widely known (or rarity 1 in old cache rows), less otherwise. */
const FAMOUS_SHARE = 0.0015;

/**
 * Day of a prompt from its id (`d9r3` is day 9), or null for ids of another shape.
 *
 * @param id - Prompt id.
 * @returns Day number or null.
 */
export function promptDay(id: string): number | null {
  const match = /^[di](\d+)[rc]\d+$/u.exec(id);
  return match === null ? null : Number(match[1]);
}

/**
 * Step of a valid answer outside the list in the rare mode.
 *
 * @param promptId - Prompt id; picks the kind scale from KIND_SCALE_DAY on.
 * @param share - Share the judge sent, already capped at NEW_ANSWER_CAP.
 * @returns Step: 14 or 15 on the kind scale, 13..15 before it.
 */
export function newAnswerStep(promptId: string, share: number): number {
  const day = promptDay(promptId);
  // The IT Edition (ids `i<day>r<n>`) started after the kind scale, so all its days use it.
  if (day !== null && (promptId.startsWith("i") || day >= KIND_SCALE_DAY)) {
    return share > FAMOUS_SHARE ? TOP_STEP - 1 : TOP_STEP;
  }
  return rareStep(share);
}
/** Shortest and longest answer after normalisation (DESIGN § 5.1 step 1). */
export const MIN_LENGTH = 2;
export const MAX_LENGTH = 60;
/** How many answers the hint and the timeout line show. */
export const HINT_SIZE = 3;

/** Lower bounds of the share for steps 1..14 of the rare mode; below the last one is step 15 (DESIGN § 3.2). */
const RARE_FLOORS: ReadonlyArray<number> = [
  0.4, 0.25, 0.16, 0.1, 0.063, 0.04, 0.025, 0.016, 0.01, 0.0063, 0.004, 0.0025, 0.0016, 0.001,
];
/** Endings cut once from words of 5+ letters, longest first (DESIGN § 5.1 step 5). */
const ENDINGS: ReadonlyArray<string> = [
  "ого",
  "его",
  "ому",
  "ему",
  "ами",
  "ями",
  "ом",
  "ем",
  "ой",
  "ей",
  "ах",
  "ях",
  "а",
  "я",
  "у",
  "ю",
  "е",
  "и",
  "ы",
].toSorted((left, right) => right.length - left.length);
const STEM_MIN = 5;
/** Squares of the share text, top of the ladder first (Amal, 2026-12-21): `[lowest step, square]`. */
const SQUARES: ReadonlyArray<readonly [number, string]> = [
  [14, "🟩"],
  [10, "🟨"],
  [6, "🟧"],
  [1, "🟥"],
];
const MISS_SQUARE = "⬜";
const PERCENT = 100;
const FUZZY_SHORT = 4;
const FUZZY_MEDIUM = 8;

/** The two modes of a day. */
export type Mode = "rare" | "common";
export const MODES: ReadonlyArray<Mode> = ["rare", "common"];

/**
 * One edition of the game: the main «Кто хочет стать криллионером?» or the IT Edition (Amal 2026-12-30: a separate
 * game with its own card, address and tables of the day on the same engine; daily, rarest mode only, day 0 is
 * 31 December 2026). Components read the edition from `EditionContext` (`src/components/games/krillioner/edition.ts`).
 */
export interface KrillionerEdition {
  /** Game id: data folder `public/games/<id>/`, localStorage and account keys; never changes. */
  id: "krillioner" | "krillioner-it";
  /** Name of the game in each language. */
  names: Readonly<Record<Lang, string>>;
  /** Day 0 of the edition (months count from 0). */
  anchor: Anchor;
  /** Newest day with a built day file. */
  lastDay: number;
  /** Path of the game on the site. */
  path: "/krillioner" | "/krillioner-it";
  /** Modes the edition plays, in the order of the start screen. */
  modes: ReadonlyArray<Mode>;
  /** Game keys of the tables of the day in games-accounts `RANK`, one per mode. */
  tables: Readonly<Record<Mode, string>>;
}

/** The main edition: two modes, Russian prompts with an English layer. */
export const KRILLIONER_EDITION: KrillionerEdition = {
  anchor: KRILLIONER_ANCHOR,
  id: KRILLIONER_ID,
  lastDay: KRILLIONER_LAST_DAY,
  modes: MODES,
  names: KRILLIONER_NAMES,
  path: KRILLIONER_PATH,
  tables: { common: "krillioner-common", rare: "krillioner-rare" },
};

/** Newest built day of the IT Edition (`public/games/krillioner-it/dayN.json`); `scripts/sync-days.ts` reads it. */
export const KRILLIONER_IT_LAST_DAY = 30;

/**
 * The IT Edition (Amal 2026-12-30): questions on IT, AI and data science, written in English with a Russian
 * translation (`text` is Russian, `en.text` English, as in the main edition); answers in either language count.
 * Day files: `public/games/krillioner-it/dayN.json`, prompt ids `i<day>r<n>`, `common` empty.
 */
export const KRILLIONER_IT_EDITION: KrillionerEdition = {
  anchor: { day: 31, month: 11, year: 2026 },
  id: "krillioner-it",
  lastDay: KRILLIONER_IT_LAST_DAY,
  modes: ["rare"],
  names: {
    en: "Who Wants to Be a Krillioner? IT Edition",
    ru: "Кто хочет стать криллионером? IT Edition",
  },
  path: "/krillioner-it",
  tables: { common: "krillioner-it-common", rare: "krillioner-it-rare" },
};

/** Name of a mode as the start screen shows it, per language. */
export const MODE_NAMES: Readonly<Record<Lang, Readonly<Record<Mode, string>>>> = {
  en: { common: "Most common", rare: "Rarest" },
  ru: { common: "Самый частый", rare: "Самый редкий" },
};

const answerSchema = z.object({
  /** Words the player can type besides the canonical form, lower case. */
  a: z.array(z.string()),
  /** Canonical display form. */
  c: z.string(),
  /** Estimated share of players giving this answer, 0..1. */
  s: z.number().min(0).max(1),
  /** English display form; the English interface shows it instead of `c` (scripts/add_en.py). */
  en: z.string().optional(),
});

/** The English layer of a prompt (content/en/dayN_en.txt, merged by scripts/add_en.py). */
const promptEnSchema = z.object({
  text: z.string(),
  note: z.string().optional().default(""),
  /** Extra instructions for the judge in English. */
  hint: z.string().optional().default(""),
  /** Why the golden answer is golden, in English. */
  golden: z.string().optional().default(""),
  /** Reasons for English reject entries, keyed by the entry. */
  rejectWhy: z.record(z.string(), z.string()).optional().default({}),
});

const promptSchema = z.object({
  answers: z.array(answerSchema).min(1),
  golden: z.object({ c: z.string(), why: z.string() }).nullable(),
  id: z.string(),
  judgeHint: z.string().optional().default(""),
  note: z.string().optional().default(""),
  reject: z.array(z.string()),
  /** Short reasons shown under «Не засчитано» for some reject entries, keyed by the entry. */
  rejectWhy: z.record(z.string(), z.string()).optional().default({}),
  strip: z.array(z.string()),
  text: z.string(),
  en: promptEnSchema.optional(),
});

/** One day: seven prompts per mode (BUILD_SPEC § 1). */
export const krillionerDaySchema = z.object({
  // Empty in the IT Edition, which plays the rarest mode only.
  common: z.array(promptSchema).default([]),
  day: z.number().int(),
  rare: z.array(promptSchema).min(1),
});
export type KrillionerDay = z.infer<typeof krillionerDaySchema>;
export type Prompt = z.infer<typeof promptSchema>;
export type ListAnswer = z.infer<typeof answerSchema>;
export type PromptEn = z.infer<typeof promptEnSchema>;

/** Where the verdict on an answer came from. */
export const sourceSchema = z.enum(["list", "fuzzy", "cache", "llm", "fallback", "timeout"]);
export type Source = z.infer<typeof sourceSchema>;

const doneSchema = z.object({
  /** What the player typed; empty on a timeout. */
  raw: z.string(),
  /** Canonical form of the answer; empty on a timeout. */
  canonical: z.string(),
  /** Share of players with this answer; null when unknown (judge failure, timeout). */
  share: z.number().nullable(),
  step: z.number().int().min(0).max(TOP_STEP),
  /** Roubles won (rare) or lost (common) on this prompt. */
  rub: z.number(),
  source: sourceSchema,
  /** Whether this is the golden answer of the prompt. */
  golden: z.boolean(),
  /** The judge's word on a new answer it accepted; absent otherwise. */
  note: z.string().optional(),
});
export type DoneAnswer = z.infer<typeof doneSchema>;

/** What a player did in one mode, kept in localStorage (DESIGN § 5.8 item 3). */
export const modeStateSchema = z.object({
  /** Index of the shown prompt; its reveal is up while `answers` already holds it; past the last prompt = finished. */
  qi: z.number().int().min(0),
  /** When the current prompt's time runs out, ms since epoch; null before the prompt starts. */
  deadlineAt: z.number().nullable(),
  /** When the judge started on the current attempt, ms since epoch; the timer stands still meanwhile. */
  pausedAt: z.number().nullable(),
  /** Closed prompts, in order. */
  answers: z.array(doneSchema),
  /** Prompt index where the hint was opened (rare mode, once per day). */
  hintAt: z.number().int().nullable(),
});
export type ModeState = z.infer<typeof modeStateSchema>;

/**
 * Fresh state of a mode: on the first prompt, timer not started.
 *
 * @returns The state.
 */
export function newModeState(): ModeState {
  return { answers: [], deadlineAt: null, hintAt: null, pausedAt: null, qi: 0 };
}

/**
 * Two digits of a month or a day of the month.
 *
 * @param value - The number.
 * @returns `01`..`31`.
 */
function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Calendar date of a day, counted from {@link KRILLIONER_ANCHOR}.
 *
 * @param day - Day index.
 * @param edition - The edition; the main one when left out.
 * @returns `YYYY-MM-DD`, such as `2026-12-20` for day 0.
 */
export function dateKeyOf(
  day: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): string {
  const date = dateSince(edition.anchor, day);
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The day to show for a requested day: today when none is asked for, else the asked day kept between day 0 and the
 * last day that opens: today for players, the newest built day for the site owner (Amal 2026-12-22: days ahead open
 * only for him, as in the other games).
 *
 * @param requested - Day from the address, or undefined.
 * @param today - Today's day.
 * @param last - Last day that opens; today when left out.
 * @returns Day index.
 */
export function shownDay(requested: number | undefined, today: number, last = today): number {
  return Math.max(0, Math.min(requested ?? today, last));
}

/**
 * Today's day of the game on the player's clock: days since {@link KRILLIONER_ANCHOR}, kept between day 0 and the
 * newest built day.
 *
 * @param now - Time in ms.
 * @param edition - The edition; the main one when left out.
 * @returns Day index.
 */
export function krillionerToday(
  now: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): number {
  return Math.max(0, Math.min(dayIndexSince(edition.anchor, now), edition.lastDay));
}

/**
 * localStorage key of a mode's state on one day.
 *
 * @param mode - The mode.
 * @param day - Day index.
 * @param edition - The edition; the main one when left out.
 * @returns Key such as `krillioner_2026-12-20_rare`: by date, so a new day never reads an old day's record.
 */
export function stateKey(
  mode: Mode,
  day: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): string {
  return `${edition.id}_${dateKeyOf(day, edition)}_${mode}`;
}

/**
 * Older localStorage key of a mode's state on one day, or null when it has none.
 *
 * @param mode - The mode.
 * @param day - Day index.
 * @param edition - The edition; the main one when left out.
 * @returns `krillioner_day1_rare` for day 0, else null.
 */
export function legacyStateKey(
  mode: Mode,
  day: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): string | null {
  return day === 0 && edition.id === KRILLIONER_ID ? `${LEGACY_DAY0_PREFIX}${mode}` : null;
}

/**
 * Whether all prompts of a mode are closed.
 *
 * @param state - The mode's state.
 * @param prompts - Prompts of the mode.
 * @returns True when finished.
 */
export function isFinished(state: Readonly<ModeState>, prompts: ReadonlyArray<Prompt>): boolean {
  return state.qi >= prompts.length;
}

/**
 * Whether the reveal of the shown prompt is up: the prompt is closed but the player has not moved on.
 *
 * @param state - The mode's state.
 * @returns True during the reveal.
 */
export function isRevealed(state: Readonly<ModeState>): boolean {
  return state.answers.length > state.qi;
}

/** Product events of a mode, named as the other games send them (`useDayAnalytics`). */
export type ModeEvent = "day_started" | "day_finished";

/**
 * Product events a change of a mode's state makes: `day_started` when the mode starts, `day_finished` when its last
 * prompt closes. A state that came from storage or a sync is never a change, so it sends nothing.
 *
 * @param before - The mode's state before the change, null when not started.
 * @param next - The state after the change.
 * @param prompts - Prompts of the mode.
 * @returns The events, in order.
 */
export function modeEvents(
  before: Readonly<ModeState> | null,
  next: Readonly<ModeState>,
  prompts: ReadonlyArray<Prompt>,
): Array<ModeEvent> {
  const events: Array<ModeEvent> = [];
  if (before === null) {
    events.push("day_started");
  }
  if (isFinished(next, prompts) && (before === null || !isFinished(before, prompts))) {
    events.push("day_finished");
  }
  return events;
}

/**
 * Starts the first prompt of a mode.
 *
 * @param now - Current time, ms.
 * @returns The state with the clock running.
 */
export function startMode(now: number): ModeState {
  return { ...newModeState(), deadlineAt: now + PROMPT_SECONDS * 1000 };
}

/**
 * Closes the shown prompt with an answer or a timeout; the reveal comes up.
 *
 * @param state - The mode's state.
 * @param done - How the prompt was closed.
 * @returns The new state.
 */
export function closePrompt(state: Readonly<ModeState>, done: Readonly<DoneAnswer>): ModeState {
  return { ...state, answers: [...state.answers, done], deadlineAt: null, pausedAt: null };
}

/**
 * Leaves the reveal for the next prompt, whose clock starts now.
 *
 * @param state - The mode's state.
 * @param now - Current time, ms.
 * @returns The new state.
 */
export function nextPrompt(state: Readonly<ModeState>, now: number): ModeState {
  return { ...state, deadlineAt: now + PROMPT_SECONDS * 1000, pausedAt: null, qi: state.qi + 1 };
}

/**
 * Normalises a typed answer (DESIGN § 5.1 step 1, § 5.7): lower case, ё -> е, quotes, dots, commas and brackets
 * removed, dashes and runs of spaces -> one space, only letters, digits and spaces kept, service words removed.
 *
 * @param raw - What the player typed.
 * @param strip - Service words of the prompt.
 * @returns The normalised answer.
 */
export function normalise(raw: string, strip: ReadonlyArray<string> = []): string {
  const base = raw
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll(/[-‐-―_/]/gu, " ")
    .replaceAll(/[^\p{L}\p{N} ]/gu, "")
    .replaceAll(/\s+/gu, " ")
    .trim();
  if (strip.length === 0) {
    return base;
  }
  const service = new Set(strip.map((word) => normalise(word)));
  const words = base.split(" ");
  const kept = words.filter((word) => !service.has(word));
  let joined = kept.join(" ");
  for (const phrase of service) {
    if (phrase.includes(" ")) {
      joined = ` ${joined} `.replaceAll(` ${phrase} `, " ").trim();
    }
  }
  return joined;
}

/**
 * Levenshtein distance of two strings.
 *
 * @param left - One string.
 * @param right - Other string.
 * @returns Edits needed.
 */
export function levenshtein(left: string, right: string): number {
  const a = Array.from(left);
  const b = Array.from(right);
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let col = 1; col <= b.length; col += 1) {
      const cost = a[row - 1] === b[col - 1] ? 0 : 1;
      current.push(
        Math.min(
          (previous[col] ?? 0) + 1,
          (current[col - 1] ?? 0) + 1,
          (previous[col - 1] ?? 0) + cost,
        ),
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

/**
 * Typos allowed for an answer of this length (DESIGN § 5.1 step 4): up to 4 letters 0, 5..8 one, 9+ two.
 *
 * @param answer - Normalised answer.
 * @returns Allowed distance.
 */
export function tolerance(answer: string): number {
  const length = answer.replaceAll(" ", "").length;
  if (length <= FUZZY_SHORT) {
    return 0;
  }
  return length <= FUZZY_MEDIUM ? 1 : 2;
}

/**
 * Cuts one ending off every word of 5+ letters (DESIGN § 5.1 step 5): «пушкина» -> «пушкин».
 *
 * @param answer - Normalised answer.
 * @returns The stem.
 */
export function stem(answer: string): string {
  return answer
    .split(" ")
    .map((word) => {
      if (word.length < STEM_MIN) {
        return word;
      }
      const ending = ENDINGS.find((each) => word.endsWith(each));
      return ending === undefined ? word : word.slice(0, -ending.length);
    })
    .join(" ");
}

/**
 * What the client-side check decided (DESIGN § 5.1 steps 1-5, step 4 as changed in BUILD_SPEC § 3): a list answer,
 * a listed wrong answer with its reason ("" if none), a bad length, or the judge.
 */
export type Match =
  | { kind: "list"; index: number; how: "exact" | "fuzzy" | "stem" }
  | { kind: "reject"; why: string }
  | { kind: "length"; tooShort: boolean }
  | { kind: "judge"; norm: string };

function keysOf(prompt: Readonly<Prompt>, answer: Readonly<ListAnswer>): Array<string> {
  return [answer.c, ...answer.a].flatMap((key) => {
    const norm = normalise(key, prompt.strip);
    return norm === "" ? [] : [norm];
  });
}

function uniqueIndex(indexes: ReadonlyArray<number>): number | "none" | "many" {
  const set = new Set(indexes);
  if (set.size === 0) {
    return "none";
  }
  const [only] = set;
  return set.size === 1 && only !== undefined ? only : "many";
}

/**
 * The reason shown under «Не засчитано» for a reject entry.
 *
 * @param prompt - The prompt.
 * @param entry - The reject entry as the day file has it.
 * @param lang - Language of the reason: English reasons are keyed by English entries.
 * @returns The reason, or "".
 */
function rejectWhyOf(prompt: Readonly<Prompt>, entry: string, lang: Lang): string {
  const norm = normalise(entry, prompt.strip);
  const reasons = lang === "en" ? (prompt.en?.rejectWhy ?? {}) : prompt.rejectWhy;
  const found = Object.entries(reasons).find(([key]) => normalise(key, prompt.strip) === norm);
  return found?.[1] ?? "";
}

/**
 * Near misses within tolerance (BUILD_SPEC § 3): a reject entry when it is the nearest candidate or ties with the
 * nearest list answer; else one list answer is taken as typed correctly, and two or more go to the judge.
 *
 * @param prompt - The prompt.
 * @param keys - Normalised keys of each list answer.
 * @param norm - The normalised answer.
 * @param lang - Language of the reject reason.
 * @returns The decision, or null when nothing is near.
 */
function nearMiss(
  prompt: Readonly<Prompt>,
  keys: ReadonlyArray<ReadonlyArray<string>>,
  norm: string,
  lang: Lang,
): Match | null {
  const allowed = tolerance(norm);
  if (allowed === 0) {
    return null;
  }
  const near = keys
    .flatMap((list, index) => {
      const distance = Math.min(...list.map((key) => levenshtein(key, norm)));
      return distance <= allowed ? [{ distance, index }] : [];
    })
    .toSorted((left, right) => left.distance - right.distance || left.index - right.index);
  const rejects = prompt.reject
    .flatMap((entry) => {
      const distance = levenshtein(normalise(entry, prompt.strip), norm);
      return distance <= allowed ? [{ distance, entry }] : [];
    })
    .toSorted((left, right) => left.distance - right.distance);
  const [nearestReject] = rejects;
  const [nearest] = near;
  if (
    nearestReject !== undefined &&
    (nearest === undefined || nearestReject.distance <= nearest.distance)
  ) {
    return { kind: "reject", why: rejectWhyOf(prompt, nearestReject.entry, lang) };
  }
  if (nearest === undefined) {
    return null;
  }
  return near.length === 1
    ? { how: "fuzzy", index: nearest.index, kind: "list" }
    : { kind: "judge", norm };
}

/**
 * Checks an answer against the prompt's list: normalisation, exact match and aliases (a one-letter list answer such
 * as «C» counts; any other one-letter answer is too short), exact rejects, one-ending
 * stems, then near misses within the typo tolerance (one list answer near: taken; a reject entry as near: refused).
 * What is left goes to the judge.
 *
 * @param prompt - The prompt.
 * @param raw - What the player typed.
 * @param lang - Language of the reject reason.
 * @returns The decision.
 */
export function matchAnswer(prompt: Readonly<Prompt>, raw: string, lang: Lang = "ru"): Match {
  const norm = normalise(raw, prompt.strip);
  const length = norm.length;
  if (length > MAX_LENGTH) {
    return { kind: "length", tooShort: false };
  }
  const keys = prompt.answers.map((answer) => keysOf(prompt, answer));
  const exact = length === 0 ? -1 : keys.findIndex((list) => list.includes(norm));
  if (exact !== -1) {
    return { how: "exact", index: exact, kind: "list" };
  }
  if (length < MIN_LENGTH) {
    return { kind: "length", tooShort: true };
  }
  const rejected = prompt.reject.find((entry) => normalise(entry, prompt.strip) === norm);
  if (rejected !== undefined) {
    return { kind: "reject", why: rejectWhyOf(prompt, rejected, lang) };
  }
  const root = stem(norm);
  const same = uniqueIndex(
    keys.flatMap((list, index) =>
      list.some((key) => key === root || stem(key) === root) ? [index] : [],
    ),
  );
  if (same !== "none" && same !== "many") {
    return { how: "stem", index: same, kind: "list" };
  }
  return nearMiss(prompt, keys, norm, lang) ?? { kind: "judge", norm };
}

/**
 * Index of the list answer whose canonical form or alias equals a canonical name, such as the judge's.
 *
 * @param prompt - The prompt.
 * @param canonical - Name to look up.
 * @returns The index, or -1.
 */
export function listIndexOf(prompt: Readonly<Prompt>, canonical: string): number {
  const norm = normalise(canonical, prompt.strip);
  if (norm === "") {
    return -1;
  }
  return prompt.answers.findIndex((answer) => keysOf(prompt, answer).includes(norm));
}

/**
 * Step of the rare mode for a share of players (DESIGN § 3.2, lower bounds inclusive).
 *
 * @param share - Share of players, 0..1.
 * @returns Step 1..15.
 */
export function rareStep(share: number): number {
  const index = RARE_FLOORS.findIndex((floor) => share >= floor);
  return index === -1 ? TOP_STEP : index + 1;
}

/**
 * Step of the common mode by the answer's place in the list: the leader is step 15, the second place step 14 and so
 * on down to step 1; equal shares share a place (Amal 2026-12-20: the second answer loses 500 000).
 *
 * @param share - Share of the answer.
 * @param shares - Shares of all list answers of the prompt.
 * @returns Step 1..15.
 */
export function commonStep(share: number, shares: ReadonlyArray<number>): number {
  const above = new Set(shares.filter((other) => other > share)).size;
  return Math.max(1, TOP_STEP - above);
}

/** How many answers each sum shows after the game (Amal 2026-12-28: «топ-3 по каждой из позиций»). */
export const PAID_TOP = 3;

/** One sum of the list after the game: the list answers that win (or lose) it, the golden and the commonest first. */
export interface PaidTier {
  step: number;
  rub: number;
  answers: ReadonlyArray<ListAnswer>;
  /** How many more list answers pay the same. */
  more: number;
}

/**
 * What each list answer of a prompt paid, grouped by sum, the best sum first (JUDGE_FIX_PLAN § 4.2; Amal 2026-12-28).
 *
 * @param prompt - The prompt.
 * @param mode - The mode: rare sums are wins, common ones losses.
 * @param limit - Answers shown per sum.
 * @returns Tiers from step 15 down.
 */
export function paidTiers(prompt: Readonly<Prompt>, mode: Mode, limit = PAID_TOP): Array<PaidTier> {
  const shares = prompt.answers.map((answer) => answer.s);
  const goldenKey = prompt.golden === null ? "" : normalise(prompt.golden.c);
  const isGolden = (answer: Readonly<ListAnswer>): boolean =>
    mode === "rare" && goldenKey !== "" && normalise(answer.c) === goldenKey;
  const byStep = new Map<number, Array<ListAnswer>>();
  for (const answer of prompt.answers) {
    let step = mode === "rare" ? rareStep(answer.s) : commonStep(answer.s, shares);
    if (isGolden(answer)) {
      step = TOP_STEP;
    }
    byStep.set(step, [...(byStep.get(step) ?? []), answer]);
  }
  return [...byStep.entries()]
    .sort((left, right) => right[0] - left[0])
    .map(([step, answers]) => {
      const sorted = [...answers].sort(
        (left, right) => Number(isGolden(right)) - Number(isGolden(left)) || right.s - left.s,
      );
      return {
        answers: sorted.slice(0, limit),
        more: Math.max(0, sorted.length - limit),
        rub: mode === "rare" ? rareMoney(step) : commonLoss(step),
        step,
      };
    });
}

/**
 * Roubles a step wins in the rare mode.
 *
 * @param step - Step 0..15.
 * @returns Roubles.
 */
export function rareMoney(step: number): number {
  return LADDER[step] ?? 0;
}

/**
 * Roubles a step loses in the common mode: 1 000 000 minus the rare mode's prize of the same step, so the leader
 * loses 0, the second place 500 000, the third 750 000; a miss loses 1 000 000.
 *
 * @param step - Step 0..15.
 * @returns Roubles lost.
 */
export function commonLoss(step: number): number {
  return MISS_LOSS - rareMoney(step);
}

/**
 * Bank of a mode after the closed prompts.
 *
 * @param mode - The mode.
 * @param answers - Closed prompts.
 * @returns Roubles.
 */
export function bankOf(mode: Mode, answers: ReadonlyArray<Pick<DoneAnswer, "rub">>): number {
  const sum = answers.reduce((total, answer) => total + answer.rub, 0);
  return mode === "rare" ? sum : Math.max(0, COMMON_START - sum);
}

/**
 * Share of the prompt's most common answer.
 *
 * @param prompt - The prompt.
 * @returns The leader's share.
 */
export function leaderShare(prompt: Readonly<Prompt>): number {
  return Math.max(...prompt.answers.map((answer) => answer.s));
}

/** The judge's verdict as the client receives it (BUILD_SPEC § 4). */
export interface JudgeVerdict {
  valid: boolean;
  canonical: string;
  share: number;
  source: "cache" | "llm" | "fallback";
  /** A spelling the judge already knows (its dictionary, or another player confirmed it): accepted without asking. */
  known?: boolean | undefined;
  /** The judge's short explanation for the player; absent on a judge failure. */
  reason?: string | undefined;
}

/**
 * Scores an accepted answer: the golden answer of the rare mode as step 15, a list answer by its share, a judge's new answer by the capped share (rare) or as
 * step 1 (common), a judge failure as step 1 in both modes (BUILD_SPEC § 2).
 *
 * @param input - What was accepted.
 * @param input.mode - The mode.
 * @param input.prompt - The prompt.
 * @param input.raw - What the player typed.
 * @param input.listIndex - Index of the list answer, or -1 for an answer outside the list.
 * @param input.verdict - The judge's verdict when the judge decided.
 * @returns The closed prompt.
 */
export function scoreAccepted(input: {
  mode: Mode;
  prompt: Readonly<Prompt>;
  raw: string;
  listIndex: number;
  verdict?: Readonly<JudgeVerdict>;
  /** True when a typo was corrected to the list answer. */
  fuzzy?: boolean;
}): DoneAnswer {
  const { mode, prompt, raw, listIndex, verdict, fuzzy } = input;
  const listed = prompt.answers[listIndex];
  const golden = (canonical: string): boolean =>
    prompt.golden !== null && normalise(prompt.golden.c) === normalise(canonical);
  const close = (
    step: number,
    share: number | null,
    canonical: string,
    source: Source,
  ): DoneAnswer => {
    // The golden answer always wins the million in the rare mode, whatever its share (Amal 2026-12-23).
    const top = mode === "rare" && golden(canonical) ? TOP_STEP : step;
    return {
      canonical,
      golden: golden(canonical),
      raw,
      rub: mode === "rare" ? rareMoney(top) : commonLoss(top),
      share,
      source,
      step: top,
    };
  };
  if (verdict?.source === "fallback") {
    return close(1, null, raw.trim(), "fallback");
  }
  let source: Source = verdict === undefined ? "list" : verdict.source;
  if (fuzzy === true) {
    source = "fuzzy";
  }
  if (listed !== undefined) {
    const step =
      mode === "rare"
        ? rareStep(listed.s)
        : commonStep(
            listed.s,
            prompt.answers.map((answer) => answer.s),
          );
    return close(step, listed.s, listed.c, source);
  }
  const canonical = verdict === undefined || verdict.canonical === "" ? raw : verdict.canonical;
  const note =
    verdict?.reason === undefined || verdict.reason === "" ? {} : { note: verdict.reason };
  if (mode === "common") {
    return { ...close(1, verdict?.share ?? null, canonical, source), ...note };
  }
  const share = Math.min(verdict?.share ?? NEW_ANSWER_CAP, NEW_ANSWER_CAP);
  return { ...close(newAnswerStep(prompt.id, share), share, canonical, source), ...note };
}

/**
 * A prompt closed by the clock: 0 ₽ in the rare mode, a 1 000 000 loss in the common one.
 *
 * @param mode - The mode.
 * @returns The closed prompt.
 */
export function timedOut(mode: Mode): DoneAnswer {
  return {
    canonical: "",
    golden: false,
    raw: "",
    rub: mode === "rare" ? 0 : MISS_LOSS,
    share: null,
    source: "timeout",
    step: 0,
  };
}

/**
 * How a list answer is shown: its English form in the English interface, else the canonical one.
 *
 * @param answer - The list answer.
 * @param lang - Language of the interface.
 * @returns Text.
 */
export function answerLabel(answer: Readonly<ListAnswer>, lang: Lang): string {
  return lang === "en" && answer.en !== undefined && answer.en !== "" ? answer.en : answer.c;
}

/**
 * How a closed answer's canonical form is shown: a list answer in the interface's language, anything else as is.
 *
 * @param prompt - The prompt.
 * @param canonical - Canonical form, as the closed prompt keeps it.
 * @param lang - Language of the interface.
 * @returns Text.
 */
export function canonicalLabel(prompt: Readonly<Prompt>, canonical: string, lang: Lang): string {
  if (lang === "ru") {
    return canonical;
  }
  const listed = prompt.answers[listIndexOf(prompt, canonical)];
  return listed === undefined ? canonical : answerLabel(listed, lang);
}

/** What a prompt says in one language: the text, the note under it and why its golden answer is golden. */
export interface PromptWords {
  text: string;
  note: string;
  golden: string;
}

/**
 * The prompt's words in the interface's language; Russian when the prompt has no English layer.
 *
 * @param prompt - The prompt.
 * @param lang - Language of the interface.
 * @returns Text, note and golden reason.
 */
export function promptWords(prompt: Readonly<Prompt>, lang: Lang): PromptWords {
  if (lang === "en" && prompt.en !== undefined) {
    return { golden: prompt.en.golden, note: prompt.en.note, text: prompt.en.text };
  }
  return { golden: prompt.golden?.why ?? "", note: prompt.note, text: prompt.text };
}

/**
 * The golden answer as the interface shows it.
 *
 * @param prompt - The prompt.
 * @param lang - Language of the interface.
 * @returns Text, or null when the prompt has no golden answer.
 */
export function goldenLabel(prompt: Readonly<Prompt>, lang: Lang): string | null {
  return prompt.golden === null ? null : canonicalLabel(prompt, prompt.golden.c, lang);
}

/**
 * The rarest answers of the list, shown after a timeout in the rare mode.
 *
 * @param prompt - The prompt.
 * @param lang - Language of the interface.
 * @returns Up to three answers, rarest first.
 */
export function rarestAnswers(prompt: Readonly<Prompt>, lang: Lang = "ru"): Array<string> {
  return prompt.answers
    .toSorted((left, right) => left.s - right.s)
    .slice(0, HINT_SIZE)
    .map((answer) => answerLabel(answer, lang));
}

/**
 * The most common answers of the list: the hint of the rare mode.
 *
 * @param prompt - The prompt.
 * @param lang - Language of the interface.
 * @returns Up to three answers, most common first.
 */
export function commonestAnswers(prompt: Readonly<Prompt>, lang: Lang = "ru"): Array<string> {
  return prompt.answers
    .toSorted((left, right) => right.s - left.s)
    .slice(0, HINT_SIZE)
    .map((answer) => answerLabel(answer, lang));
}

type Titles = ReadonlyArray<readonly [number, Readonly<Record<Lang, string>>]>;
const RARE_TITLES: Titles = [
  [7_000_000, { en: "Krillioner", ru: "Криллионер" }],
  [1_000_000, { en: "Millionaire", ru: "Миллионер" }],
  [100_000, { en: "Fast lane", ru: "Скоростная полоса" }],
  [1, { en: "Passenger", ru: "Попутчик" }],
];
const COMMON_TITLES: Titles = [
  [7_000_000, { en: "Krillioner", ru: "Криллионер" }],
  [6_000_000, { en: "Life of the party", ru: "Душа компании" }],
  [1_000_000, { en: "Millionaire", ru: "Миллионер" }],
  [1, { en: "Lone wolf", ru: "Сам по себе" }],
];
const STALLED: Readonly<Record<Lang, string>> = { en: "The chair stalled", ru: "Кресло заглохло" };

/**
 * Title of the day by its result (DESIGN § 3.4 for the rare mode, § 3.6 for the common one).
 *
 * @param mode - The mode.
 * @param bank - Result of the day, roubles.
 * @param lang - Language of the interface.
 * @returns The title.
 */
export function titleOf(mode: Mode, bank: number, lang: Lang = "ru"): string {
  const table = mode === "rare" ? RARE_TITLES : COMMON_TITLES;
  return (table.find(([floor]) => bank >= floor)?.[1] ?? STALLED)[lang];
}

/**
 * Square of one prompt in the share text, counted from the top of the ladder (Amal, 2026-12-21): the top two steps
 * (14-15) green, places 3-6 from the top (steps 10-13) yellow, places 7-10 (steps 6-9) orange, places 11-15
 * (steps 1-5) red, no step (timeout or refused answer) grey.
 *
 * @param step - Step 0..15.
 * @returns One square.
 */
export function stepBar(step: number): string {
  return SQUARES.find(([lowest]) => step >= lowest)?.[1] ?? MISS_SQUARE;
}

/**
 * Formats the money of the day: roubles with spaces between thousands (`126 500 ₽`), or in the English interface
 * pounds with commas (`£126,500`, DESIGN § 3.5 item 1: same numbers, other currency).
 *
 * @param rub - The sum.
 * @param space - Space between groups and before ₽; a no-break space in the interface.
 * @param lang - Language of the interface.
 * @returns Text.
 */
export function formatRub(rub: number, space = " ", lang: Lang = "ru"): string {
  const digits = String(Math.round(Math.abs(rub)));
  const sign = rub < 0 ? "-" : "";
  if (lang === "en") {
    return `${sign}£${digits.replaceAll(/\B(?=(\d{3})+(?!\d))/gu, ",")}`;
  }
  const groups = digits.replaceAll(/\B(?=(\d{3})+(?!\d))/gu, space);
  return `${sign}${groups}${space}₽`;
}

/**
 * Money won or lost on a prompt; nothing won or lost has no sign.
 *
 * @param sign - "+" in the rare mode, "-" in the common one.
 * @param rub - The sum.
 * @param lang - Language of the interface.
 * @returns Text such as «+ 4 000 ₽» or «0 ₽», with no-break spaces.
 */
export function signedRub(sign: "+" | "-", rub: number, lang: Lang = "ru"): string {
  const sum = formatRub(rub, "\u00A0", lang);
  return rub === 0 ? sum : `${sign}\u00A0${sum}`;
}

/**
 * Share of players as the reveal shows it: «~12%», «~0,8%», «меньше 0,1%»; in English `~0.8%`, `under 0.1%`.
 *
 * @param share - Share, 0..1.
 * @param lang - Language of the interface.
 * @returns Text.
 */
export function formatShare(share: number, lang: Lang = "ru"): string {
  const percent = share * PERCENT;
  if (percent < 0.1) {
    return lang === "en" ? "under 0.1%" : "меньше 0,1%";
  }
  const digits = percent >= 10 ? 0 : 1;
  const text = percent.toFixed(digits);
  return `~${lang === "en" ? text : text.replace(".", ",")}%`;
}

/**
 * Share in a narrow table column: `12%`, `<0.1%`.
 *
 * @param share - Share, 0..1.
 * @param lang - Language of the interface.
 * @returns Text.
 */
export function shortShare(share: number, lang: Lang = "ru"): string {
  return formatShare(share, lang).replace("~", "").replace("меньше ", "<").replace("under ", "<");
}

/** One finished mode, as the share text needs it. */
export interface ModeResult {
  mode: Mode;
  steps: ReadonlyArray<number>;
  bank: number;
  /** Mark of the mode's table of the day after the sum, such as ` 🏆` (see `leadCup`); none when missing. */
  cup?: string;
}

/**
 * The text to copy (PURGATORY_PLAN § 2.1): per finished mode a line with the link, day, mode and result, then a
 * line of squares; both modes in one message when both are played.
 *
 * @param link - Address of the game, such as `https://imangulov.uk/krillioner`.
 * @param results - Finished modes, rare first.
 * @param lang - Language of the interface.
 * @param day - Day index.
 * @returns The text.
 */
export function shareText(
  link: string,
  results: ReadonlyArray<ModeResult>,
  lang: Lang = "ru",
  day: number,
): string {
  return results
    .map(
      (result) =>
        `${link} #${String(day)} ${MODE_NAMES[lang][result.mode]} -- ${formatRub(result.bank, " ", lang)}${result.cup ?? ""}\n${result.steps.map((step) => stepBar(step)).join("")}`,
    )
    .join("\n\n");
}

/** A stretch of the drawn road from the host's desk to the palace (Tanya's art, 2026-12-20). */
export interface Zone {
  /** Name of the stretch, for screen readers. */
  name: string;
  /** The same in English. */
  en: string;
}

/** The ten stretches of the road; the chair reaches the palace only with the top step on every prompt. */
export const ZONES: ReadonlyArray<Zone> = [
  { name: "Стол ведущего", en: "Host's desk" },
  { name: "Камеры и софиты", en: "Cameras and lights" },
  { name: "Зрительный зал", en: "Studio audience" },
  { name: "Закулисье", en: "Backstage" },
  { name: "Парковка телецентра", en: "TV centre car park" },
  { name: "Улица у телецентра", en: "Street outside the TV centre" },
  { name: "Шоссе", en: "Motorway" },
  { name: "Въезд в город", en: "Edge of the city" },
  { name: "Центр города", en: "City centre" },
  { name: "Дворец и Биг-Бен", en: "Palace and Big Ben" },
];
/** Prompts a mode has in a day: seven top steps take the chair to the palace. */
export const RIDE_PROMPTS = 7;

/** Steps the ladder marks as milestones. */
export const MILESTONES: ReadonlyArray<number> = [5, 10];
/** Pause between the ladder stopping and the chair moving, ms. */
export const HOLD_MS = 900;
/** How long the wheels spin in place after an answer that moves nothing, ms. */
export const SPIN_MS = 600;

const RUN_BASE_MS = 200;
const RUN_STEP_MS = 80;
const JOY_FROM = 10;
const FLY_BASE_MS = 800;
const FLY_ZONE_MS = 1100;
const FLY_STEP_BASE_MS = 600;
const FLY_STEP_MS = 150;
const FLY_MAX_MS = 7000;

/** A pose of the shrimp in the chair. */
export type Pose = "think" | "joy" | "meh" | "shock" | "hold";

/**
 * How long the highlight runs up the ladder: 200 + 80 x step ms, nothing for step 0.
 *
 * @param step - Step 0..15.
 * @returns Milliseconds.
 */
export function ladderRunMs(step: number): number {
  return step <= 0 ? 0 : RUN_BASE_MS + RUN_STEP_MS * step;
}

/**
 * The pose the shrimp takes once the ladder stops.
 *
 * @param step - Step 0..15.
 * @returns Shock for step 0, joy from step 10, a shrug between.
 */
export function poseAfter(step: number): Pose {
  if (step <= 0) {
    return "shock";
  }
  return step >= JOY_FROM ? "joy" : "meh";
}

/**
 * Where the chair stands after the closed prompts of a mode: every prompt moves it by its step, the same way in both
 * modes and for the first prompt as for the last, so seven top steps reach the palace and a miss leaves it in place.
 * Steps, not money: the ladder doubles per step, and money made the first million fly half the road (Amal,
 * 2026-12-20).
 *
 * @param answers - Closed prompts.
 * @returns Stretches from the host's desk, 0..9.
 */
export function routeOf(answers: ReadonlyArray<Pick<DoneAnswer, "step">>): number {
  const steps = answers.reduce((total, answer) => total + answer.step, 0);
  const last = ZONES.length - 1;
  return Math.min(last, (last * steps) / (TOP_STEP * RIDE_PROMPTS));
}

/**
 * How long the chair flies after an answer: longer for a longer way and for a higher step, at most 7 s.
 *
 * @param distance - Stretches to fly.
 * @param step - Step 0..15.
 * @returns Milliseconds, 0 when the chair stays.
 */
export function flightMs(distance: number, step: number): number {
  if (distance <= 0) {
    return 0;
  }
  const byWay = FLY_BASE_MS + FLY_ZONE_MS * distance;
  const byStep = FLY_STEP_BASE_MS + FLY_STEP_MS * step;
  return Math.min(FLY_MAX_MS, Math.round(Math.max(byWay, byStep)));
}

/**
 * Length of the whole ride after an answer: the ladder, the pause, then the flight or the spin in place.
 *
 * @param step - Step 0..15.
 * @param distance - Stretches to fly.
 * @returns Milliseconds.
 */
export function rideMs(step: number, distance: number): number {
  const flight = flightMs(distance, step);
  return ladderRunMs(step) + HOLD_MS + (flight > 0 ? flight : SPIN_MS);
}

/**
 * Milliseconds left on the current prompt; the clock stands still while the judge works.
 *
 * @param state - The mode's state.
 * @param now - Current time, ms.
 * @returns Milliseconds left, not below 0; the full time before the prompt starts.
 */
export function timeLeft(state: Readonly<ModeState>, now: number): number {
  if (state.deadlineAt === null) {
    return PROMPT_SECONDS * 1000;
  }
  const at = state.pausedAt ?? now;
  return Math.max(0, state.deadlineAt - at);
}

/**
 * Restarts the clock after the judge: the deadline moves by the time the judge took, at most JUDGE_MAX_MS (15 s).
 *
 * @param state - The mode's state.
 * @param now - Current time, ms.
 * @returns The state with the clock running.
 */
export function resumeClock(state: Readonly<ModeState>, now: number): ModeState {
  if (state.pausedAt === null || state.deadlineAt === null) {
    return { ...state, pausedAt: null };
  }
  const paused = Math.min(Math.max(0, now - state.pausedAt), JUDGE_MAX_MS);
  return { ...state, deadlineAt: state.deadlineAt + paused, pausedAt: null };
}

/**
 * Game keys of the tables of the day in games-accounts `RANK`: one table per mode, Russian and English players
 * together (owner decisions 2026-12-21).
 */
export const KRILLIONER_TABLES: Readonly<Record<Mode, string>> = KRILLIONER_EDITION.tables;

/**
 * A finished mode as the table of the day takes it: money of the day, higher first; the game has no overall timer,
 * so time is 0 and equal sums share a place (games-accounts `RANK` `time: false`).
 *
 * @param mode - The mode.
 * @param answers - Answers of the mode.
 * @param archive - Whether the day was played from the archive, after its own date.
 * @returns The result to send.
 */
export function tableResultOf(
  mode: Mode,
  answers: ReadonlyArray<Pick<DoneAnswer, "rub">>,
  archive = false,
): DayResult {
  return { archive, cols: null, ms: 0, outcome: "solved", score: bankOf(mode, answers) };
}
