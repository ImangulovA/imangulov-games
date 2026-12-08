import { describe, expect, it } from "vitest";

import {
  autoEmptyCells,
  cellSides,
  edgeKey,
  isTrackSolved,
  lockedEdges,
  newTrackState,
  setEmptyMark,
  setRail,
  tapRail,
  trackCounts,
} from "@/lib/games/train-tracks";
import type { TrackDay } from "@/lib/games/train-tracks";

// Day -1 of the original project.
const DAY: TrackDay = {
  colClues: [3, 3, 3, 3],
  cols: 4,
  exits: [
    [3, 0, "S"],
    [3, 1, "S"],
  ],
  givens: [
    [3, 0, "NS"],
    [3, 1, "ES"],
  ],
  rowClues: [2, 4, 2, 4],
  rows: 4,
  solution: [
    [3, 0, "NS"],
    [2, 0, "NS"],
    [1, 0, "ES"],
    [1, 1, "NW"],
    [0, 1, "ES"],
    [0, 2, "SW"],
    [1, 2, "NE"],
    [1, 3, "SW"],
    [2, 3, "NS"],
    [3, 3, "NW"],
    [3, 2, "EW"],
    [3, 1, "ES"],
  ],
  tier: "beginner",
};

describe("Train Tracks", () => {
  it("starts with the given rails and counts the entrance cells as track", () => {
    const state = newTrackState(DAY);

    expect(cellSides(DAY, new Set(state.edges), 3, 0).sides).toEqual(["N", "S"]);
    expect(trackCounts(DAY, new Set(state.edges)).rows).toEqual([0, 0, 1, 3]);
  });

  it("crosses out the empty cells of a row or column that already has all its track", () => {
    const state = setRail(newTrackState(DAY), DAY, [0, 1, "E"], true);

    expect([...autoEmptyCells(DAY, new Set(state.edges))]).toEqual(["0,0", "0,3"]);
    expect(autoEmptyCells(DAY, new Set(newTrackState(DAY).edges)).size).toBe(0);
  });

  it("never erases a given rail", () => {
    const state = newTrackState(DAY);

    expect(setRail(state, DAY, [3, 0, "N"], false).edges).toEqual(state.edges);
    expect(setEmptyMark(state, DAY, [3, 0], true).blocked).toEqual([]);
  });

  it("is solved exactly when the drawn rails equal the solution", () => {
    let state = newTrackState(DAY);
    const rails: Array<readonly [number, number, "N" | "E" | "S" | "W"]> = [
      [2, 0, "N"],
      [1, 0, "E"],
      [1, 1, "N"],
      [0, 1, "E"],
      [0, 2, "S"],
      [1, 2, "E"],
      [1, 3, "S"],
      [2, 3, "S"],
      [3, 3, "W"],
    ];
    for (const rail of rails) {
      state = setRail(state, DAY, rail, true);
    }

    expect(state.done).toBe(true);
    expect(isTrackSolved(DAY, lockedEdges(DAY))).toBe(false);
    expect(setRail(state, DAY, [0, 0, "E"], true).done).toBe(false);
  });

  it("a tap next to one open end extends the track into the tapped cell", () => {
    const state = tapRail(newTrackState(DAY), DAY, [1, 0]);

    expect(state?.edges).toContain(edgeKey(1, 0, "S"));
    expect(tapRail(newTrackState(DAY), DAY, [2, 2])?.edges).toContain(edgeKey(2, 2, "S"));
  });

  it("a tap between two open ends bridges them", () => {
    const start = setRail(newTrackState(DAY), DAY, [2, 2, "N"], true);
    const state = tapRail(start, DAY, [2, 1]);

    expect(state?.edges).toEqual(expect.arrayContaining([edgeKey(2, 1, "W"), edgeKey(2, 1, "E")]));
  });

  it("ignores a tap it cannot read as one move", () => {
    const fresh = newTrackState(DAY);
    let loop = setRail(fresh, DAY, [0, 2, "E"], true);
    loop = setRail(loop, DAY, [0, 2, "S"], true);
    loop = setRail(loop, DAY, [0, 3, "S"], true);

    // No open end next to the cell.
    expect(tapRail(fresh, DAY, [1, 1])).toBeNull();
    // The cell is an open end itself, with nowhere obvious to go.
    expect(tapRail(fresh, DAY, [2, 0])).toBeNull();
    // Marked empty.
    expect(tapRail(setEmptyMark(fresh, DAY, [1, 0], true), DAY, [1, 0])).toBeNull();
    // Joining the two ends of one piece would close a loop.
    expect(tapRail(loop, DAY, [1, 2])).toBeNull();
  });
});
