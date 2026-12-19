/**
 * Copies the Kakuro lesson (the rules and the tutorial steps, RU and EN) out of the logic-puzzles sandbox, where
 * `kakuro/build_onboarding.py` writes it into `kakuro/index.html` as `<script id="tutorial-data">`, to
 * `src/lib/games/kakuro-lesson.json`.
 *
 * Run `bun scripts/sync-kakuro-lesson.ts` after the sandbox lesson changed. The sandbox is looked up next to this repo
 * (`../logic-puzzles`) or under `DAYS_SRC`, as in `sync-days.ts`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { z } from "zod";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = process.env["DAYS_SRC"] ?? path.resolve(ROOT, "..");
const PAGE = path.join(SOURCE, "logic-puzzles/kakuro/index.html");
const TARGET = path.join(ROOT, "src/lib/games/kakuro-lesson.json");

const html = readFileSync(PAGE, "utf8");
const match =
  /<script type="application\/json" id="tutorial-data">(?<data>[\s\S]*?)<\/script>/u.exec(html);
const data = match?.groups?.["data"];
if (data === undefined) {
  throw new Error(`No tutorial-data in ${PAGE}`);
}
const lesson = z.json().parse(JSON.parse(data.replaceAll(/<!--\/?TUT-->/gu, "")));
writeFileSync(TARGET, `${JSON.stringify(lesson, null, 2)}\n`);
process.stdout.write(`wrote ${path.relative(ROOT, TARGET)}\n`);
