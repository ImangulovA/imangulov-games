/**
 * Copies the logic-puzzle prototypes (sandbox `personal_projects/logic-puzzles`) into `public/purgatory/` for the
 * test hub /purgatory. Each game becomes `public/purgatory/<game>.html`, served at `/purgatory/<game>` (static
 * assets: `.html` is dropped from the address), with its data in `public/purgatory/assets/<game>/` and the shared
 * mascot script and pictures in `public/purgatory/assets/`.
 *
 * Paths in the copied pages are rewritten to absolute ones, the mascot bar gets the back link to /purgatory, and
 * the pages get `noindex`. Run `bun run sync:purgatory` after the prototypes changed; the sandbox is looked up next
 * to this repo (`../logic-puzzles`) or under `PURGATORY_SRC`. Files that are no longer in the sandbox are reported,
 * never removed.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

/** Games of the test hub; the same ids as the sandbox folders and the mascot file names. */
export const PURGATORY_GAMES = ["akari", "nurikabe", "kakuro", "star-battle", "troix"] as const;

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = process.env["PURGATORY_SRC"] ?? path.resolve(ROOT, "../logic-puzzles");
const OUT = path.join(ROOT, "public/purgatory");
const ASSETS = "/purgatory/assets";

function copy(from: string, to: string): void {
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
}

function rewrite(game: string, html: string): string {
  let out = html.replace(
    /<script src="\.\.\/_shared\/mascot\.js" data-game="([a-z-]+)"><\/script>/u,
    `<script src="${ASSETS}/mascot.js" data-game="$1" data-back="/purgatory"></script>`,
  );
  out = out.replaceAll(/<script src="([a-z-]+\.js)"><\/script>/gu, `<script src="${ASSETS}/${game}/$1"></script>`);
  out = out.replace("<head>", '<head>\n<meta name="robots" content="noindex">');
  if (!out.includes(`${ASSETS}/mascot.js`)) {
    throw new Error(`${game}: the page has no mascot script`);
  }
  return out;
}

function main(): void {
  if (!existsSync(SOURCE)) {
    throw new Error(`No sandbox at ${SOURCE}; set PURGATORY_SRC`);
  }
  copy(path.join(SOURCE, "_shared/mascot.js"), path.join(OUT, "assets/mascot.js"));
  for (const file of readdirSync(path.join(SOURCE, "_shared/mascots"))) {
    copy(path.join(SOURCE, "_shared/mascots", file), path.join(OUT, "assets/mascots", file));
  }
  for (const game of PURGATORY_GAMES) {
    const dir = path.join(SOURCE, game);
    const html = readFileSync(path.join(dir, "index.html"), "utf8");
    for (const [, file] of html.matchAll(/<script src="([a-z-]+\.js)"><\/script>/gu)) {
      copy(path.join(dir, file ?? ""), path.join(OUT, "assets", game, file ?? ""));
    }
    writeFileSync(path.join(OUT, `${game}.html`), rewrite(game, html));
    process.stdout.write(`${game}: copied\n`);
  }
  const known = new Set<string>([...PURGATORY_GAMES.map((game) => `${game}.html`), "assets"]);
  for (const file of readdirSync(OUT)) {
    if (!known.has(file)) {
      process.stdout.write(`? public/purgatory/${file}: not in the sandbox; left in place\n`);
    }
  }
}

main();
