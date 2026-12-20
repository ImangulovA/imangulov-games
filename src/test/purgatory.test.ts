import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { HUB_GAMES } from "@/lib/hub/games";
import { PURGATORY_GAMES, purgatoryMascot, purgatoryPath, solvedCount } from "@/lib/hub/purgatory";

const PUBLIC = path.resolve(import.meta.dirname, "../../public");

describe("purgatory", () => {
  it("counts solved puzzles from the prototype's record", () => {
    expect(solvedCount(null)).toBe(0);
    expect(solvedCount("not json")).toBe(0);
    expect(solvedCount('{"akari-001":1,"akari-002":1}')).toBe(2);
  });

  it("has a page, its scripts and all five mascot poses for every prototype", () => {
    for (const game of PURGATORY_GAMES.filter((each) => each.route === undefined)) {
      const page = path.join(PUBLIC, `${purgatoryPath(game)}.html`);
      expect(existsSync(page), page).toBe(true);
      const html = readFileSync(page, "utf8");
      for (const [, src] of html.matchAll(/<script src="([^"]+)"/gu)) {
        expect(existsSync(path.join(PUBLIC, src ?? "")), `${game.id}: ${String(src)}`).toBe(true);
      }
      expect(html).toContain('content="noindex"');
      expect(html).toContain(`data-game="${game.id}"`);
      for (const pose of ["good", "think", "win"] as const) {
        expect(existsSync(path.join(PUBLIC, purgatoryMascot(game, pose)))).toBe(true);
      }
      for (const pose of ["bad", "sleep"]) {
        expect(
          existsSync(path.join(PUBLIC, `/purgatory/assets/mascots/${game.id}-${pose}.webp`)),
        ).toBe(true);
      }
    }
  });

  it("opens games with a route in the app and keeps them off the main hub", () => {
    const routed = PURGATORY_GAMES.filter((each) => each.route !== undefined);
    expect(routed.map((game) => purgatoryPath(game))).toEqual(["/purgatory/krillioner"]);
    for (const game of routed) {
      expect(existsSync(path.join(PUBLIC, `${purgatoryPath(game)}.html`))).toBe(false);
      expect(HUB_GAMES.some((hub) => hub.id === game.id)).toBe(false);
    }
    expect(solvedCount('{"rare":1,"common":1}')).toBe(2);
  });
});
