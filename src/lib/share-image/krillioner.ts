import {
  bankOf,
  formatRub,
  KRILLIONER_DAY,
  KRILLIONER_NAME,
  KRILLIONER_PATH,
  MODE_NAMES,
  titleOf,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { DoneAnswer, Mode } from "@/lib/games/krillioner";

import { leaderLabel, shareLink } from "./common";
import type { ShareCard } from "./types";

const NBSP = "\u00A0";
/** A result from this sum on is a good day: the headline turns green. */
const GOOD_BANK = 1_000_000;

/** One finished mode. */
export interface KrillionerPlayed {
  mode: Mode;
  answers: ReadonlyArray<DoneAnswer>;
}

/**
 * The result picture of a finished day (PURGATORY_PLAN § 2.2): the sum and title of the day, seven columns per
 * played mode, a star over a golden answer; no answers, no mascot.
 *
 * @param input - Played modes, stage colours and the date.
 * @param input.played - Finished modes, rare first.
 * @param input.colors - CSS colour of each prompt's stage, by prompt index.
 * @param input.date - Date of the day, such as «21 декабря».
 * @returns The picture's data.
 */
export function krillionerCard(input: {
  played: ReadonlyArray<KrillionerPlayed>;
  colors: ReadonlyArray<string>;
  date: string;
}): ShareCard {
  const { played, colors, date } = input;
  const [main] = played;
  const mode = main?.mode ?? "rare";
  const bank = bankOf(mode, main?.answers ?? []);
  const golden = main?.answers.filter((answer) => answer.golden).length ?? 0;
  return {
    fileName: `krillioner-${String(KRILLIONER_DAY)}.png`,
    frame: {
      caption: titleOf(mode, bank),
      headline: formatRub(bank, NBSP),
      leaderLabel: leaderLabel("ru"),
      leading: false,
      link: shareLink(KRILLIONER_PATH),
      note:
        golden > 0
          ? `Золотых ответов: ${String(golden)} из ${String(main?.answers.length ?? 0)}`
          : "",
      subtitle: `День ${String(KRILLIONER_DAY)}, ${date}`,
      title: KRILLIONER_NAME,
      tone: bank >= GOOD_BANK ? "ok" : "text",
    },
    hero: {
      groups: played.map((each) => ({
        columns: each.answers.map((answer, index) => ({
          color: colors[index] ?? "",
          golden: answer.golden,
          step: answer.step,
        })),
        label: MODE_NAMES[each.mode],
        total: formatRub(bankOf(each.mode, each.answers), NBSP),
      })),
      kind: "krillioner",
      top: TOP_STEP,
    },
  };
}
