import { describe, expect, it } from "vitest";

import { cycleCell, fleetTray, fleetView, isFleetSolved, markCell } from "@/lib/games/battleships";
import type { FleetDay, FleetState } from "@/lib/games/battleships";
import { cellKey } from "@/lib/games/train-tracks";

// Day -1 of the original project.
const DAY: FleetDay = {
  colClues: [4, 1, 0, 0, 4, 0, 1],
  cols: 7,
  fleet: [4, 3, 2, 1],
  givens: [
    [0, 0, "endE"],
    [0, 4, "water"],
  ],
  rowClues: [3, 0, 0, 1, 2, 2, 2],
  rows: 7,
  solution: [
    [0, 0],
    [0, 1],
    [0, 6],
    [3, 4],
    [4, 0],
    [4, 4],
    [5, 0],
    [5, 4],
    [6, 0],
    [6, 4],
  ],
  tier: "hard",
};

const SOLVED: FleetState = {
  done: false,
  ship: DAY.solution.map(([row, col]) => cellKey(row, col)).filter((key) => key !== "0,0"),
  water: [],
};

describe("Battleships", () => {
  it("accepts the solution and fills the rest with water", () => {
    const view = fleetView(DAY, SOLVED);

    expect(isFleetSolved(DAY, view)).toBe(true);
    expect(view.kinds.get("1,3")).toBe("water");
    expect(fleetTray(DAY, view.found).every((ship) => ship.done)).toBe(true);
  });

  it("rejects ships that touch at a corner even when the counts match", () => {
    const moved = { ...SOLVED, ship: SOLVED.ship.map((key) => (key === "0,6" ? "1,1" : key)) };

    expect(isFleetSolved(DAY, fleetView(DAY, moved))).toBe(false);
  });

  it("cycles a cell ship, water, empty and never changes a given cell", () => {
    const empty: FleetState = { done: false, ship: [], water: [] };
    const ship = cycleCell(empty, DAY, "3,1");
    const water = cycleCell(ship, DAY, "3,1");

    expect(ship.ship).toEqual(["3,1"]);
    expect(water.water).toEqual(["3,1"]);
    expect(cycleCell(water, DAY, "3,1")).toEqual(empty);
    expect(cycleCell(empty, DAY, "0,0")).toBe(empty);
  });

  it("skips the empty step where the cell would still show automatic water", () => {
    // Row 1 needs no ships, so an empty cell there already shows water.
    const water: FleetState = { done: false, ship: [], water: ["1,3"] };

    expect(cycleCell(water, DAY, "1,3").ship).toEqual(["1,3"]);
    expect(cycleCell(water, DAY, "1,3").water).toEqual([]);
  });
});

describe("markCell", () => {
  it("paints a cell to the asked mark and leaves given cells alone", () => {
    const empty: FleetState = { done: false, ship: [], water: [] };
    const ship = markCell(empty, DAY, "3,3", "ship");
    const water = markCell(ship, DAY, "3,3", "water");

    expect(ship.ship).toEqual(["3,3"]);
    expect(markCell(ship, DAY, "3,3", "ship")).toBe(ship);
    expect(water).toEqual({ done: false, ship: [], water: ["3,3"] });
    expect(markCell(water, DAY, "3,3", "empty")).toEqual(empty);
    expect(markCell(empty, DAY, "0,0", "water")).toBe(empty);
  });
});
