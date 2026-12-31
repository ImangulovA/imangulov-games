import { z } from "zod";

import { useEffect } from "react";

import { queuePush, SYNCED_EVENT } from "@/lib/account/sync";
import {
  JUDGE_MAX_MS,
  KRILLIONER_EDITION,
  KRILLIONER_ID,
  KRILLIONER_IT_EDITION,
  KRILLIONER_LAST_DAY,
  modeStateSchema,
  MODES,
  legacyStateKey,
  stateKey,
} from "@/lib/games/krillioner";
import type {
  JudgeVerdict,
  KrillionerEdition,
  Mode,
  ModeState,
  Source,
} from "@/lib/games/krillioner";
import type { Lang } from "@/lib/lang";

/** The judge Worker (BUILD_SPEC § 4). */
export const JUDGE_API = "https://krillioner-judge.ru-catfishing.workers.dev";
/** Random id of this browser, sent with every judge call and log line. */
const CLIENT_KEY = `${KRILLIONER_ID}_client`;
/** Finished modes, read by the purgatory hub as `{ rare: 1, common: 1 }`. */
export const SOLVED_KEY = `${KRILLIONER_ID}-solved`;

const verdictSchema = z.object({
  canonical: z.string(),
  share: z.number().min(0).max(1),
  reason: z.string().max(200).optional(),
  source: z.enum(["cache", "llm", "fallback"]),
  known: z.boolean().optional(),
  valid: z.boolean(),
});

const solvedSchema = z.record(z.string(), z.unknown());

/** Prompts in each mode of every day file; a mode is finished once `qi` reaches it. */
const PROMPTS_PER_MODE = 7;

/**
 * Account game id of a mode. Each mode syncs with the account like a daily game: records `krillioner-<mode>_day<N>`
 * go through `POST /api/sync` (`src/lib/account/sync.ts`), so a day played on one device opens finished on another.
 *
 * @param mode - The mode.
 * @param edition - The edition; the main one when left out.
 * @returns `krillioner-rare`, `krillioner-common` or `krillioner-it-rare`.
 */
export function accountGameOf(
  mode: Mode,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): string {
  return `${edition.id}-${mode}`;
}

/** Account game ids of every mode of both editions, for the first sync of a page. */
export const KRILLIONER_ACCOUNT_GAMES: ReadonlyArray<string> = [
  KRILLIONER_EDITION,
  KRILLIONER_IT_EDITION,
].flatMap((edition) => edition.modes.map((mode) => accountGameOf(mode, edition)));

/**
 * localStorage key of a mode's day in the account format.
 *
 * @param mode - The mode.
 * @param day - Day index.
 * @param edition - The edition; the main one when left out.
 * @returns Key such as `krillioner-rare_day3`.
 */
export function syncKey(
  mode: Mode,
  day: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): string {
  return `${accountGameOf(mode, edition)}_day${String(day)}`;
}

const syncMetaSchema = z.object({
  finished: z.boolean(),
  finishedAt: z.number().nullable(),
  updatedAt: z.number(),
});

/**
 * The state with the meta the account merge reads (accounts spec 6.1): finished, when, last change.
 *
 * @param state - The state.
 * @param now - Time of the change, ms.
 * @param finishedAt - When the mode was first finished, if it was before.
 * @returns JSON of the record.
 */
function syncBlob(state: Readonly<ModeState>, now: number, finishedAt: number | null): string {
  const finished = state.qi >= PROMPTS_PER_MODE;
  return JSON.stringify({
    ...state,
    finished,
    finishedAt: finished ? (finishedAt ?? now) : null,
    updatedAt: now,
  });
}

function readSaved(key: string): ModeState | null {
  const saved = window.localStorage.getItem(key);
  if (saved === null) {
    return null;
  }
  const parsed = modeStateSchema.safeParse(JSON.parse(saved));
  return parsed.success ? parsed.data : null;
}

function savedFinishedAt(key: string): number | null {
  try {
    const parsed = syncMetaSchema.safeParse(JSON.parse(window.localStorage.getItem(key) ?? "null"));
    return parsed.success && parsed.data.finished ? parsed.data.finishedAt : null;
  } catch {
    return null;
  }
}

/**
 * Reads the saved state of a mode on one day: the account record first, then the older by-date keys of this browser;
 * a missing or broken record reads as null.
 *
 * @param mode - The mode.
 * @param day - Day index.
 * @param edition - The edition; the main one when left out.
 * @returns The state or null.
 */
export function loadModeState(
  mode: Mode,
  day: number,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): ModeState | null {
  try {
    const legacy = legacyStateKey(mode, day, edition);
    return (
      readSaved(syncKey(mode, day, edition)) ??
      readSaved(stateKey(mode, day, edition)) ??
      (legacy === null ? null : readSaved(legacy))
    );
  } catch {
    return null;
  }
}

/**
 * Saves the state of a mode on one day and queues it for the account (sent at once when the mode was just finished);
 * a full or blocked storage is skipped.
 *
 * @param mode - The mode.
 * @param day - Day index.
 * @param state - The state.
 * @param edition - The edition; the main one when left out.
 */
export function saveModeState(
  mode: Mode,
  day: number,
  state: Readonly<ModeState>,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): void {
  try {
    const key = syncKey(mode, day, edition);
    const before = savedFinishedAt(key);
    window.localStorage.setItem(key, syncBlob(state, Date.now(), before));
    window.localStorage.setItem(stateKey(mode, day, edition), JSON.stringify(state));
    queuePush(accountGameOf(mode, edition), day, before === null && state.qi >= PROMPTS_PER_MODE);
  } catch {
    /* Storage is full or blocked: the game goes on without saving. */
  }
}

const syncedSchema = z.object({ changed: z.array(z.number()), game: z.string() });

/**
 * Calls back when a sync brought a newer record of this day from the account (the day was played on another device).
 *
 * @param day - Day index shown.
 * @param onChanged - Reads the saved states again.
 * @param edition - The edition; the main one when left out.
 */
export function useKrillionerSynced(
  day: number,
  onChanged: () => void,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): void {
  useEffect(() => {
    const listener = (event: Event): void => {
      const parsed = syncedSchema.safeParse("detail" in event ? event.detail : null);
      if (
        parsed.success &&
        edition.modes.some((mode) => accountGameOf(mode, edition) === parsed.data.game) &&
        parsed.data.changed.includes(day)
      ) {
        onChanged();
      }
    };
    window.addEventListener(SYNCED_EVENT, listener);
    return (): void => {
      window.removeEventListener(SYNCED_EVENT, listener);
    };
  }, [day, onChanged, edition]);
}

/**
 * Copies days saved before the account sync (by-date keys only) into account records once, so the first sync sends
 * them. The time of a finished day is the deadline of its last prompt, the closest this browser knows.
 */
export function migrateToAccountRecords(): void {
  try {
    for (let day = 0; day <= KRILLIONER_LAST_DAY; day += 1) {
      for (const mode of MODES) {
        const key = syncKey(mode, day);
        const legacy = legacyStateKey(mode, day);
        const old =
          window.localStorage.getItem(key) === null
            ? (readSaved(stateKey(mode, day)) ?? (legacy === null ? null : readSaved(legacy)))
            : null;
        if (old !== null) {
          const at = old.deadlineAt ?? Date.now();
          window.localStorage.setItem(key, syncBlob(old, at, at));
        }
      }
    }
  } catch {
    /* Storage is full or blocked: this browser's days stay local. */
  }
}

/**
 * Marks a mode as played for the purgatory hub.
 *
 * @param mode - The finished mode.
 * @param edition - The edition; the main one when left out.
 */
export function markSolved(
  mode: Mode,
  edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION,
): void {
  try {
    const key = `${edition.id}-solved`;
    const saved = window.localStorage.getItem(key);
    const parsed = solvedSchema.safeParse(saved === null ? {} : JSON.parse(saved));
    const solved = parsed.success ? parsed.data : {};
    const next = Object.fromEntries(
      edition.modes.flatMap((each) => (each === mode || each in solved ? [[each, 1]] : [])),
    );
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    /* Storage is full or blocked. */
  }
}

/**
 * Key set once the «Как играть» lesson opened by itself, one per edition; not `_dayN`, so it never reads as a played day.
 *
 * @param edition - The edition; the main one when left out.
 * @returns `krillioner_intro_seen` or `krillioner-it_intro_seen`.
 */
function introKey(edition: Readonly<KrillionerEdition>): string {
  return `${edition.id}_intro_seen`;
}

/**
 * Whether the lesson already opened by itself in this browser; a blocked storage reads as not seen.
 *
 *
 * @param edition - The edition; the main one when left out.
 * @returns True once seen.
 */
export function loadIntroSeen(edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION): boolean {
  try {
    return window.localStorage.getItem(introKey(edition)) === "1";
  } catch {
    return false;
  }
}

/**
 * Marks the lesson as seen; a full or blocked storage is skipped.
 *
 * @param edition - The edition; the main one when left out.
 */
export function markIntroSeen(edition: Readonly<KrillionerEdition> = KRILLIONER_EDITION): void {
  try {
    window.localStorage.setItem(introKey(edition), "1");
  } catch {
    /* Storage is full or blocked: the lesson may open again next time. */
  }
}

/**
 * The random id of this browser, made on first use.
 *
 * @returns A uuid.
 */
export function clientId(): string {
  try {
    const saved = window.localStorage.getItem(CLIENT_KEY);
    if (saved !== null && saved !== "") {
      return saved;
    }
    const made = crypto.randomUUID();
    window.localStorage.setItem(CLIENT_KEY, made);
    return made;
  } catch {
    return crypto.randomUUID();
  }
}

/** The verdict used when the judge does not answer in time (BUILD_SPEC § 2: step 1, provisional). */
const FALLBACK: JudgeVerdict = { canonical: "", share: 0, source: "fallback", valid: true };

/**
 * Asks the judge about an answer outside the list. The body goes as text/plain, a simple request without a CORS
 * preflight. A network error, a bad reply or 9 s of silence count as a judge failure.
 *
 * @param promptId - The prompt.
 * @param answer - The normalised answer.
 * @param lang - Language of the interface; the judge words its reason in it.
 * @returns The verdict.
 */
export async function askJudge(
  promptId: string,
  answer: string,
  lang: Lang = "ru",
): Promise<JudgeVerdict> {
  try {
    const response = await fetch(`${JUDGE_API}/judge`, {
      body: JSON.stringify({ answer, clientId: clientId(), lang, promptId }),
      headers: { "Content-Type": "text/plain" },
      method: "POST",
      signal: AbortSignal.timeout(JUDGE_MAX_MS),
    });
    if (!response.ok) {
      return FALLBACK;
    }
    const parsed = verdictSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

/** Outcome of one attempt, as the answer log stores it. */
export type Verdict = "accepted" | "wrong" | "reject" | "length" | "timeout" | "suggested";

/** One line of the answer log (BUILD_SPEC § 4, `POST /answer`). */
export interface AttemptLog {
  promptId: string;
  mode: Mode;
  raw: string;
  norm: string;
  verdict: Verdict;
  source: Source | "";
  canonical: string;
  step: number;
  /** Time from the prompt's start to the attempt, ms. */
  ms: number;
  /** Language of the interface. */
  lang: Lang;
}

/**
 * Sends one attempt to the answer log as a text/plain beacon, so it needs no preflight and survives leaving the
 * page.
 *
 * @param line - The attempt.
 */
export function logAttempt(line: Readonly<AttemptLog>): void {
  try {
    const body = new Blob([JSON.stringify({ ...line, clientId: clientId() })], {
      type: "text/plain",
    });
    navigator.sendBeacon(`${JUDGE_API}/answer`, body);
  } catch {
    /* The log is best effort. */
  }
}
