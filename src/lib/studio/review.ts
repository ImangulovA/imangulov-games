import { z } from "zod";

import { callApi } from "@/lib/account/client";

/**
 * Owner's content review (`/studio/<game>`): packs and marks live in games-accounts
 * (`src/review.js`, migrations 0007-0008), never in `public/`, because this repo is public.
 * A pack is built by `daily-orbs-ru/scripts/review_pack.py`; `review_pull.py` turns the marks
 * back into the `.marks.json` the apply scripts read.
 */

/** Marks in the order the buttons show them; "" = no mark. «в» = take a reserve row. */
export const MARKS = ["ok", "+", "-", "x", "?", "в"] as const;
export type Mark = (typeof MARKS)[number] | "";

/** What each mark means, for button labels. */
export const MARK_LABEL: Readonly<Record<(typeof MARKS)[number], string>> = {
  "+": "слишком просто",
  "-": "слишком сложно",
  "?": "сомневаюсь в факте",
  ok: "нормально",
  x: "ошибка или убрать",
  в: "взять в основу",
};

/** Games with review packs, in the switcher's order; `route` is the game page that takes `?day=N`. */
export const STUDIO_GAMES = [
  { id: "krugozor", name: "Кругозор", route: "/krugozor" },
  { id: "acrosstikh", name: "Акросстих", route: "/acrosstikh" },
  { id: "krillioner", name: "Криллионер", route: "/krillioner" },
  // No game page yet: the IT Edition's questions are reviewed before the game is built.
  { id: "krillioner-it", name: "Криллионер IT", route: "/krillioner-it" },
] as const;

/**
 * Games whose page shows one line per question (mark and comment for the whole question), with
 * no answer rows or reserve, plus the owner's own questions.
 */
export const QUESTION_GAMES: ReadonlySet<string> = new Set(["krillioner", "krillioner-it"]);

/** Kinds of a Krillioner question. */
export const QUESTION_KINDS = ["rare", "common"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** Short names of the kinds, for the form and the list. */
export const KIND_LABEL: Readonly<Record<QuestionKind, string>> = {
  common: "самый частый",
  rare: "самый редкий",
};

/** Same cap as the server's MAX_COMMENT. */
export const MAX_COMMENT = 2000;

/** Day number the server uses for candidate puzzles that are not in the schedule. */
export const CANDIDATE_DAY = -1;

const rowSchema = z.object({
  answer: z.string(),
  /** Where a «reveal» picture is zoomed in, as shares of width and height. */
  focus: z.tuple([z.number(), z.number()]).optional(),
  steps: z.array(z.number()).optional(),
  image: z.string().optional(),
  no: z.string(),
  note: z.string().optional(),
  task: z.string(),
});

const reserveSchema = z.object({
  item: z.string(),
  no: z.string(),
  source: z.string().optional(),
  why: z.string(),
});

const puzzleSchema = z.object({
  accept: z.string().optional(),
  difficulty: z.union([z.number(), z.string()]),
  doubt: z.array(z.string()).optional(),
  engine: z.string(),
  id: z.string(),
  mode: z.string().optional(),
  n: z.number(),
  note: z.string().optional(),
  prompt: z.string(),
  reserve: z.array(reserveSchema),
  rows: z.array(rowSchema),
  section: z.string(),
  sources: z.array(z.string()).optional(),
  title: z.string(),
});

export const packSchema = z.object({
  built: z.string(),
  candidates: z.array(puzzleSchema),
  days: z.array(z.object({ date: z.string(), day: z.number(), puzzles: z.array(puzzleSchema) })),
  game: z.string(),
  id: z.string(),
  supply: z.array(z.string()),
});

export type ReviewPack = z.infer<typeof packSchema>;

/**
 * Which part of a pack to show: the day asked for if the pack has it, the candidates for
 * CANDIDATE_DAY if there are any (or a supply list), else the first day.
 *
 * @param pack - The pack.
 * @param day - Day from the address, if any.
 * @returns A day number of the pack, CANDIDATE_DAY, or undefined for a pack with nothing in it.
 */
export function pickDay(
  pack: Pick<ReviewPack, "candidates" | "days" | "supply">,
  day?: number,
): number | undefined {
  const extra = pack.candidates.length > 0 || pack.supply.length > 0;
  if (day === CANDIDATE_DAY && extra) {
    return CANDIDATE_DAY;
  }
  if (day !== undefined && pack.days.some((each) => each.day === day)) {
    return day;
  }
  return pack.days[0]?.day ?? (extra ? CANDIDATE_DAY : undefined);
}
export type ReviewPuzzle = z.infer<typeof puzzleSchema>;

const markSchema = z.object({
  comment: z.string(),
  day: z.number(),
  item: z.string(),
  mark: z.string(),
  puzzle: z.string(),
});

/** One saved mark or comment. */
export interface ReviewMark {
  mark: Mark;
  comment: string;
}

/**
 * Key of one row: day, puzzle and item.
 *
 * @param day - Day number, or CANDIDATE_DAY.
 * @param puzzle - Puzzle id.
 * @param item - "0" for the whole puzzle, "1".."N" for rows, "r1".."rN" for the reserve.
 * @returns The key.
 */
export function markKey(day: number, puzzle: string, item: string): string {
  return `${String(day)}|${puzzle}|${item}`;
}

/**
 * Whether a stored string is one of the marks.
 *
 * @param value - Stored mark.
 * @returns The mark, or "" for anything else.
 */
export function asMark(value: string): Mark {
  const found = MARKS.find((each) => each === value);
  return found ?? "";
}

/**
 * Counts what the owner has done in a pack: rows with a mark other than «ok» or with a comment.
 *
 * @param marks - Marks by key.
 * @returns Rows that ask for a change, and rows touched at all.
 */
/** Rows the owner touched, and those that ask for a change. */
export interface MarkCount {
  flagged: number;
  touched: number;
}

export function countMarks(marks: ReadonlyMap<string, ReviewMark>): MarkCount {
  let flagged = 0;
  let touched = 0;
  for (const each of marks.values()) {
    if (each.mark !== "" || each.comment !== "") {
      touched += 1;
    }
    if ((each.mark !== "" && each.mark !== "ok") || each.comment !== "") {
      flagged += 1;
    }
  }
  return { flagged, touched };
}

/** Main answer and accepted variants. */
export interface AnswerParts {
  main: string;
  variants: Array<string>;
}

/**
 * Splits «такса|таксик|такс» into the main answer and the accepted variants.
 *
 * @param answer - Answer cell of a row.
 * @returns Main answer and the rest.
 */
export function splitAnswer(answer: string): AnswerParts {
  const [main = "", ...variants] = answer.split("|").map((each) => each.trim());
  return { main, variants: variants.filter((each) => each !== "") };
}

/** Why a read failed: not signed in, not the owner, or anything else. */
export type ReadError = "signed-out" | "forbidden" | "failed";

/** A read's outcome. */
export type Read<T> = { kind: "ok"; value: T } | { kind: "error"; error: ReadError };

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

function readError<T>(status: number): Read<T> {
  if (status === UNAUTHORIZED) {
    return { error: "signed-out", kind: "error" };
  }
  return { error: status === FORBIDDEN ? "forbidden" : "failed", kind: "error" };
}

/**
 * Lists a game's review packs, newest first.
 *
 * @param game - Game id.
 * @returns Pack ids, or why they cannot be read.
 */
export async function fetchPacks(game: string): Promise<Read<Array<string>>> {
  const reply = await callApi(`/review/packs?game=${encodeURIComponent(game)}`);
  const parsed = z.object({ packs: z.array(z.object({ id: z.string() })) }).safeParse(reply.data);
  if (!reply.ok || !parsed.success) {
    return readError(reply.status);
  }
  return { kind: "ok", value: parsed.data.packs.map((each) => each.id) };
}

/**
 * Reads one pack.
 *
 * @param id - Pack id.
 * @returns The pack, or why it cannot be read.
 */
export async function fetchPack(id: string): Promise<Read<ReviewPack>> {
  const reply = await callApi(`/review/pack?id=${encodeURIComponent(id)}`);
  const parsed = z.object({ pack: packSchema }).safeParse(reply.data);
  if (!reply.ok || !parsed.success) {
    return readError(reply.status);
  }
  return { kind: "ok", value: parsed.data.pack };
}

/**
 * Reads the owner's marks of one pack.
 *
 * @param pack - Pack id.
 * @returns Marks by key, or why they cannot be read.
 */
export async function fetchMarks(pack: string): Promise<Read<Map<string, ReviewMark>>> {
  const reply = await callApi(`/review?pack=${encodeURIComponent(pack)}`);
  const parsed = z.object({ marks: z.array(markSchema) }).safeParse(reply.data);
  if (!reply.ok || !parsed.success) {
    return readError(reply.status);
  }
  const out = new Map<string, ReviewMark>();
  for (const each of parsed.data.marks) {
    out.set(markKey(each.day, each.puzzle, each.item), {
      comment: each.comment,
      mark: asMark(each.mark),
    });
  }
  return { kind: "ok", value: out };
}

/**
 * Saves one row's mark and comment.
 *
 * @param pack - Pack id.
 * @param day - Day number, or CANDIDATE_DAY.
 * @param puzzle - Puzzle id.
 * @param item - Row id.
 * @param value - Mark and comment.
 * @returns Whether the server stored it.
 */
export async function saveMark(
  pack: string,
  day: number,
  puzzle: string,
  item: string,
  value: Readonly<ReviewMark>,
): Promise<boolean> {
  try {
    const reply = await callApi("/review", {
      comment: value.comment.slice(0, MAX_COMMENT),
      day,
      item,
      mark: value.mark,
      pack,
      puzzle,
    });
    return reply.ok;
  } catch {
    return false;
  }
}

/**
 * The owner's own question ideas. They need no new table: each is a review mark of the
 * pseudo-pack `<game>-own` (no such pack exists, the server does not ask), day CANDIDATE_DAY,
 * puzzle `own-<id>`, item "0", the question as JSON in the comment, and mark «x» once removed.
 * Rows are never deleted, so a removed question can be brought back.
 */
export interface OwnQuestion {
  /** Puzzle id, `own-<base36 time of creation>`. */
  id: string;
  text: string;
  note: string;
  kind: QuestionKind;
  /** Day it is meant for, or null for any day. */
  day: number | null;
  removed: boolean;
}

const ownBodySchema = z.object({
  day: z.number().int().nullable(),
  kind: z.enum(QUESTION_KINDS),
  note: z.string(),
  text: z.string(),
});

const OWN_ID = /^own-[a-z0-9]{1,40}$/u;

const jsonSchema = z.json();

function parseJson(text: string): z.infer<typeof jsonSchema> {
  try {
    const parsed = jsonSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Pseudo-pack that holds a game's own questions.
 *
 * @param game - Game id.
 * @returns Pack id, e.g. `krillioner-own`.
 */
export function ownPackId(game: string): string {
  return `${game}-own`;
}

/**
 * Id for a new own question.
 *
 * @param now - Milliseconds since the epoch.
 * @returns `own-` and the time in base 36.
 */
export function newOwnId(now: number): string {
  return `own-${now.toString(36)}`;
}

/**
 * The comment that stores an own question.
 *
 * @param question - The question.
 * @returns JSON of text, note, kind and day.
 */
export function encodeOwn(question: Readonly<OwnQuestion>): string {
  const { day, kind, note, text } = question;
  return JSON.stringify({ day, kind, note: note.trim(), text: text.trim() });
}

/**
 * Reads an own question back from a stored mark.
 *
 * @param row - Stored puzzle id, mark and comment.
 * @returns The question, or null for a row that is not one.
 */
export function decodeOwn(row: {
  puzzle: string;
  mark: string;
  comment: string;
}): OwnQuestion | null {
  if (!OWN_ID.test(row.puzzle)) {
    return null;
  }
  const body = parseJson(row.comment);
  const parsed = ownBodySchema.safeParse(body);
  if (!parsed.success || parsed.data.text === "") {
    return null;
  }
  return { ...parsed.data, id: row.puzzle, removed: row.mark === "x" };
}

/**
 * Reads a game's own questions, newest first, removed ones included.
 *
 * @param game - Game id.
 * @returns The questions, or why they cannot be read.
 */
export async function fetchOwnQuestions(game: string): Promise<Read<Array<OwnQuestion>>> {
  const reply = await callApi(`/review?pack=${encodeURIComponent(ownPackId(game))}`);
  const parsed = z.object({ marks: z.array(markSchema) }).safeParse(reply.data);
  if (!reply.ok || !parsed.success) {
    return readError(reply.status);
  }
  const out = parsed.data.marks
    .map((each) => decodeOwn(each))
    .filter((each) => each !== null)
    .toSorted((a, b) => b.id.localeCompare(a.id));
  return { kind: "ok", value: out };
}

/**
 * Saves an own question: new, edited, removed or brought back.
 *
 * @param game - Game id.
 * @param question - The question.
 * @returns Whether the server stored it; false without asking when it is too long to store.
 */
export function saveOwnQuestion(game: string, question: Readonly<OwnQuestion>): Promise<boolean> {
  const comment = encodeOwn(question);
  if (comment.length > MAX_COMMENT) {
    return Promise.resolve(false);
  }
  return saveMark(ownPackId(game), CANDIDATE_DAY, question.id, "0", {
    comment,
    mark: question.removed ? "x" : "",
  });
}
