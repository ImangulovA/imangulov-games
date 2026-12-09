import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { acrosticDaySchema, answerWords, guess, newAcrosticState, parseFact } from "@/lib/games/acrostic";
import type { AcrosticDay, AcrosticState, FactToken } from "@/lib/games/acrostic";

const FOLDER = path.resolve(import.meta.dirname, "../../public/games/acrosstikh");

function cellsOf(word: ReadonlyArray<FactToken>): Array<{ cell: number; letter: string }> {
  return word.flatMap((token) => (token.kind === "cell" ? [token] : []));
}

/**
 * Types a word letter by letter as the answer box does, then presses Enter if anything is left.
 *
 * @param day - The puzzle.
 * @param letters - The word, puzzle letters only.
 * @returns State after typing.
 */
function typeWord(day: AcrosticDay, letters: string): AcrosticState {
  let state = newAcrosticState();
  let text = "";
  let held = "";
  for (const letter of letters) {
    const result = guess(day, state, text + letter, false, held);
    ({ state, text, held } = result);
  }
  return text === "" ? state : guess(day, state, text, true, held).state;
}

const days = readdirSync(FOLDER)
  .filter((name) => /^day\d+\.json$/u.test(name))
  .map((name): [string, AcrosticDay] => [
    name,
    acrosticDaySchema.parse(JSON.parse(readFileSync(path.join(FOLDER, name), "utf8"))),
  ]);

describe("Акросстих: every shipped day", () => {
  it.each(days)("%s: every fact word and every answer word opens when typed", (_name, day) => {
    const words = [
      ...parseFact(day.fact),
      ...day.clues.flatMap((clue) => answerWords(clue)),
    ].flatMap((word) => {
      // Letter runs between marks, as targets are built («Из-за» -> «Из», «за»).
      const runs: Array<Array<FactToken>> = [[]];
      for (const token of word) {
        if (token.kind === "cell") {
          runs.at(-1)?.push(token);
        } else {
          runs.push([]);
        }
      }
      return runs.filter((run) => run.length > 0);
    });
    for (const word of words) {
      const cells = cellsOf(word);
      const known = typeWord(day, cells.map((cell) => cell.letter).join("")).known;
      expect(cells.map((cell) => cell.cell).filter((cell) => !known.includes(cell))).toEqual([]);
    }
  });
});
