/**
 * Copies the days of the original games into `public/games/<folder>/day<N>.json` and writes the range of days each
 * game has to `src/lib/games/day-ranges.json` (keyed by hub id). The originals keep their days inside the bundle
 * (`app/src/lib/game/data/days.js`), so the copy is the only way to read them here.
 *
 * Run `bun run sync:days` after a game repo got new days; `bun run sync:days --check` only reports and fails when
 * the copy is out of date. The original repos are looked up next to this one (`../<repo>`) or under `DAYS_SRC`.
 * Которыб days (`game-designer/app/src/lib/days/day<N>.json`) go to `public/days/`. Logic puzzles (Akari) come from
 * the sandbox `logic-puzzles/<game>/daily/schedule.json`, one entry per `day`.
 * Которыб days (`game-designer/app/src/lib/days/day<N>.json`) go to `public/days/`. The logic puzzles (Star Battle) come
 * from the sandbox `logic-puzzles/<game>/daily/schedule.json`, one entry per day keyed by its `day`.
 * Которыб days (`game-designer/app/src/lib/days/day<N>.json`) go to `public/days/`. Какуро days come from the
 * logic-puzzles sandbox (`logic-puzzles/kakuro/daily/schedule.json`, one entry per day with its `day` number).
 * A file with no day left in the original is reported, never removed. Кругозор pictures (`img: "img/<quiz>/<n>.jpg"`,
 * served by the original from `app/static/img`) are copied to `public/games/krugozor/img` and the paths rewritten to
 * `/games/krugozor/img/...`, so they load on every host; the original's `_z<N>` zoom crops are not copied (the new
 * design zooms the full picture). Logic puzzles (Troix) come from the sandbox `logic-puzzles/<game>/daily/schedule.json`, one
 * file per `day` of the schedule.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { z } from "zod";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = process.env["DAYS_SRC"] ?? path.resolve(ROOT, "..");
const CHECK = process.argv.includes("--check");
const RANGES_FILE = path.join(ROOT, "src/lib/games/day-ranges.json");
const KUDA_LETIM_DAYS = 1000;

type Days = Map<number, unknown>;

const arraySchema = z.object({ DAYS: z.array(z.json()) });
const keyedSchema = z.object({ DAYS: z.record(z.string(), z.json()) });
const datedSchema = z.object({ DAYS: z.array(z.looseObject({ day: z.number().int() })) });
const rankSchema = z.object({ mysteryRank: z.function({ input: [z.number()], output: z.number() }) });
const scheduleSchema = z.array(z.looseObject({ day: z.number().int() }));
const flightsSchema = z.object({ days: z.record(z.string(), z.object({ mystery: z.number() })) });
const scheduleSchema = z.array(z.looseObject({ day: z.number().int() }));

async function daysModule<T>(repo: string, file: string, schema: z.ZodType<T>): Promise<T> {
  const url = pathToFileURL(path.join(SOURCE, repo, "app/src/lib/game", file)).href;
  return schema.parse(await import(url));
}

const KRUGOZOR_IMG = "/games/krugozor/";
const imagePathSchema = z.string().regex(/^img\/[\w./-]+\.(?:jpg|png|webp)$/u);
const listSchema = z.array(z.json());
const objectSchema = z.record(z.string(), z.json());

function withOwnImages(value: z.infer<ReturnType<typeof z.json>>, found: Set<string>): z.infer<ReturnType<typeof z.json>> {
  const list = listSchema.safeParse(value);
  if (list.success) {
    return list.data.map((item) => withOwnImages(item, found));
  }
  const object = objectSchema.safeParse(value);
  if (!object.success) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(object.data).map(([key, item]) => {
      const image = imagePathSchema.safeParse(item);
      if (key === "img" && image.success) {
        found.add(image.data);
        return [key, KRUGOZOR_IMG + image.data];
      }
      return [key, withOwnImages(item, found)];
    }),
  );
}

function syncImages(repo: string, images: ReadonlySet<string>): number {
  let changes = 0;
  for (const image of images) {
    const from = path.join(SOURCE, repo, "app/static", image);
    const to = path.join(ROOT, "public/games/krugozor", image);
    const before = readBytes(to);
    if (before === null || !before.equals(readFileSync(from))) {
      changes += 1;
      process.stdout.write(`${before === null ? "+" : "~"} krugozor/${image} (${String(statSync(from).size)} B)
`);
      if (!CHECK) {
        mkdirSync(path.dirname(to), { recursive: true });
        copyFileSync(from, to);
      }
    }
  }
  return changes;
}

let imageChanges = 0;

async function byPosition(repo: string): Promise<Days> {
  const { DAYS } = await daysModule(repo, "data/days.js", arraySchema);
  const images = new Set<string>();
  const days: Days = new Map(DAYS.map((day, index) => [index, withOwnImages(day, images)]));
  imageChanges += syncImages(repo, images);
  return days;
}

async function byKey(repo: string): Promise<Days> {
  const { DAYS } = await daysModule(repo, "data/days.js", keyedSchema);
  return new Map(Object.entries(DAYS).map(([key, day]) => [Number(key), day]));
}

async function byField(repo: string): Promise<Days> {
  const { DAYS } = await daysModule(repo, "data/days.js", datedSchema);
  return new Map(DAYS.map((day) => [day.day, day]));
}

/**
 * Reads the daily schedule of a logic puzzle from the sandbox (`logic-puzzles/<game>/daily/schedule.json`): one
 * entry per day, numbered by its `day` field.
 *
 * @param game - Folder of the puzzle in `logic-puzzles`.
 * @returns The days by index.
 */
function bySchedule(game: string): Promise<Days> {
  const file = path.join(SOURCE, "logic-puzzles", game, "daily/schedule.json");
  const days = scheduleSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  return Promise.resolve(new Map(days.map((day) => [day.day, day])));
}

function byFile(repo: string, folder = path.join(SOURCE, repo, "app/src/lib/game/data/days")): Promise<Days> {
  const days: Days = new Map();
  for (const name of readdirSync(folder)) {
    const match = /^(?:day)?(-?\d+)\.json$/u.exec(name);
    if (match?.[1] !== undefined) {
      days.set(Number(match[1]), z.json().parse(JSON.parse(readFileSync(path.join(folder, name), "utf8"))));
    }
  }
  return Promise.resolve(days);
}

const scheduleSchema = z.array(z.looseObject({ day: z.number().int() }));

function bySchedule(game: string): Promise<Days> {
  const file = path.join(SOURCE, "logic-puzzles", game, "daily/schedule.json");
  const days = scheduleSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  return Promise.resolve(new Map(days.map((day) => [day.day, day])));
function bySchedule(folder: string): Promise<Days> {
  const schedule = scheduleSchema.parse(
    JSON.parse(readFileSync(path.join(SOURCE, folder, "daily/schedule.json"), "utf8")),
  );
  return Promise.resolve(new Map(schedule.map((day) => [day.day, day])));
}

const GAMES = [
  { folder: "krugozor", id: "krugozor", read: () => byPosition("krugozor") },
  { folder: "battleships", id: "battleships", read: () => byKey("battleships") },
  { folder: "train-tracks", id: "train-tracks", read: () => byKey("train_tracks") },
  { folder: "anagram-daily", id: "anagram-daily", read: () => byField("anagram-daily") },
  { folder: "ru-anagram-daily", id: "anagramma", read: () => byField("ru-anagram-daily") },
  { folder: "acrosstikh", id: "akrosstih", read: () => byFile("acrosstikh") },
  { folder: "troix", id: "troix", read: () => bySchedule("troix") },
  { folder: "akari", id: "akari", read: () => bySchedule("akari") },
  { folder: "nurikabe", id: "nurikabe", read: () => bySchedule("nurikabe") },
  {
    folder: "../days",
    id: "kotoryb",
    read: () => byFile("game-designer", path.join(SOURCE, "game-designer/app/src/lib/days")),
  },
  { folder: "star-battle", id: "star-battle", read: () => bySchedule("star-battle") },
  { folder: "kakuro", id: "kakuro", read: () => bySchedule("logic-puzzles/kakuro") },
];

function readBytes(file: string): Buffer | null {
  try {
    return readFileSync(file);
  } catch {
    return null;
  }
}

function readText(file: string): string | null {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function syncGame(folder: string, days: Days): number {
  const target = path.join(ROOT, "public/games", folder);
  mkdirSync(target, { recursive: true });
  if (!CHECK) {
    mkdirSync(target, { recursive: true });
  }
  const shipped = existsSync(target) ? readdirSync(target) : [];
  let changes = 0;
  if (!CHECK) {
    mkdirSync(target, { recursive: true });
  }
  for (const [index, day] of days) {
    const file = path.join(target, `day${String(index)}.json`);
    const text = JSON.stringify(day);
    const before = readText(file);
    if (before !== text) {
      changes += 1;
      process.stdout.write(`${before === null ? "+" : "~"} ${folder}/day${String(index)}.json\n`);
      if (!CHECK) {
        writeFileSync(file, text);
      }
    }
  }
  for (const name of existsSync(target) ? readdirSync(target) : []) {
  for (const name of shipped) {
    const match = /^day(-?\d+)\.json$/u.exec(name);
    if (match?.[1] !== undefined && !days.has(Number(match[1]))) {
      changes += 1;
      process.stdout.write(`? ${folder}/${name}: no such day in the original; left in place\n`);
    }
  }
  return changes;
}

async function checkKudaLetim(): Promise<number> {
  const { mysteryRank } = await daysModule("destination_unknown", "daily.js", rankSchema);
  const data = flightsSchema.parse(
    JSON.parse(readFileSync(path.join(ROOT, "public/games/kuda-letim/data.json"), "utf8")),
  );
  let changes = 0;
  for (let index = 0; index < KUDA_LETIM_DAYS; index += 1) {
    const shipped = data.days[String(index)]?.mystery;
    const original = mysteryRank(index) - 1;
    if (shipped !== original) {
      changes += 1;
      process.stdout.write(
        `~ kuda-letim day ${String(index)}: mystery ${String(shipped)} here, ${String(original)} in the original\n`,
      );
    }
  }
  return changes;
}

async function main(): Promise<void> {
  const ranges: Record<string, { first: number; last: number }> = {};
  let changes = 0;
  const read = await Promise.all(GAMES.map((game) => game.read()));
  for (const [position, game] of GAMES.entries()) {
    const days: Days = read[position] ?? new Map<number, unknown>();
    changes += syncGame(game.folder, days);
    const indexes = [...days.keys()];
    ranges[game.id] = { first: Math.min(...indexes), last: Math.max(...indexes) };
  }
  ranges["kuda-letim"] = { first: 0, last: KUDA_LETIM_DAYS - 1 };
  changes += imageChanges + (await checkKudaLetim());
  const text = `${JSON.stringify(ranges, null, 2)}\n`;
  if (readText(RANGES_FILE) !== text) {
    changes += 1;
    process.stdout.write("~ src/lib/games/day-ranges.json\n");
    if (!CHECK) {
      writeFileSync(RANGES_FILE, text);
    }
  }
  process.stdout.write(`${String(changes)} change(s)${CHECK ? " found" : ""}\n`);
  if (CHECK && changes > 0) {
    process.exitCode = 1;
  }
}

await main();
