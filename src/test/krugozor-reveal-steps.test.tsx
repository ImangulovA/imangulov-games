import { readFileSync } from "node:fs";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ItemsBody } from "@/components/games/krugozor/QuizBodies";
import { krugozorDaySchema, newKrugozorState } from "@/lib/games/krugozor";
import type { QuizState } from "@/lib/games/krugozor";

const day = krugozorDaySchema.parse(
  JSON.parse(readFileSync("public/games/krugozor/day29.json", "utf8")),
);
const quiz = day.puzzles.find((puzzle) => puzzle.id === "dance-zoom");
const fresh = newKrugozorState(day).quizzes[0] as QuizState;

/** The picture of one card, its zoom and whether its credit shows. */
function card(state: QuizState, index: number): { zoom: string; whole: boolean; credit: boolean } {
  if (quiz?.engine !== "reveal") {
    throw new Error("no dance-zoom in day 29");
  }
  const { container } = render(<ItemsBody quiz={quiz} state={state} onChange={() => undefined} />);
  const figure = container
    .querySelector(`img[alt="Картинка ${String(index + 1)}"]`)
    ?.closest("figure");
  const image = figure?.querySelector("img");
  return {
    zoom: image?.style.getPropertyValue("--kr-zoom") ?? "",
    whole: figure?.querySelector(".kr-reveal--whole") !== null,
    credit: figure?.querySelector("figcaption") !== null,
  };
}

describe("Кругозор pictures with their own steps", () => {
  it("shows the chosen step first: хака at ×3.2, танго at ×2", () => {
    expect(card(fresh, 3)).toEqual({ zoom: "3.2", whole: false, credit: false });
    expect(card(fresh, 0)).toEqual({ zoom: "2", whole: false, credit: false });
  });

  it("opens the picture after the first wrong guess, still without the credit", () => {
    const missed = { ...fresh, guesses: { "3": ["танго"] } };

    expect(card(missed, 3)).toEqual({ zoom: "1", whole: true, credit: false });
  });

  it("shows the credit once the picture is answered", () => {
    const solved = { ...fresh, ok: { "3": true } };

    expect(card(solved, 3).credit).toBe(true);
  });
});
