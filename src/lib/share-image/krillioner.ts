import {
  bankOf,
  formatRub,
  formatShare,
  KRILLIONER_DAY,
  KRILLIONER_NAME,
  KRILLIONER_PATH,
  MODE_NAMES,
  signedRub,
  titleOf,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { DoneAnswer, Mode } from "@/lib/games/krillioner";

import { leaderLabel, shareLink } from "./common";
import type { KrillionerRow, ShareCard, ShareHero } from "./types";

const NBSP = "\u00A0";
/** A result from this sum on is a good day: the headline turns green. */
const GOOD_BANK = 1_000_000;

/** One finished mode. */
export interface KrillionerPlayed {
  mode: Mode;
  answers: ReadonlyArray<DoneAnswer>;
}

/**
 * One row of the picture with answers.
 *
 * @param mode - The mode: rare wins roubles, common loses them.
 * @param answer - What the player did on the prompt.
 * @param color - CSS colour of the prompt's stage.
 * @returns The row.
 */
function rowOf(mode: Mode, answer: Readonly<DoneAnswer>, color: string): KrillionerRow {
  const timeout = answer.source === "timeout";
  const share =
    timeout || answer.share === null
      ? ""
      : formatShare(answer.share).replace("~", "").replace("меньше ", "<");
  return {
    answer: timeout ? "Время вышло" : answer.canonical,
    color,
    golden: answer.golden,
    share,
    step: answer.step,
    sum: signedRub(mode === "rare" ? "+" : "-", answer.rub),
  };
}

/**
 * The result picture of a finished day. Without answers (PURGATORY_PLAN § 2.2): the sum and title of the day, seven
 * columns per played mode, a star over a golden answer. With answers (§ 6): a numbered row per prompt with the
 * player's answer, share and sum. No mascot in either.
 *
 * @param input - Played modes, stage colours, the date and which picture.
 * @param input.played - Finished modes, rare first.
 * @param input.colors - CSS colour of each prompt's stage, by prompt index.
 * @param input.date - Date of the day, such as «21 декабря».
 * @param input.answers - Whether the picture shows the answers.
 * @returns The picture's data.
 */
export function krillionerCard(input: {
  played: ReadonlyArray<KrillionerPlayed>;
  colors: ReadonlyArray<string>;
  date: string;
  answers?: boolean;
}): ShareCard {
  const { played, colors, date } = input;
  const withAnswers = input.answers === true;
  const [main] = played;
  const mode = main?.mode ?? "rare";
  const bank = bankOf(mode, main?.answers ?? []);
  const golden = main?.answers.filter((answer) => answer.golden).length ?? 0;
  return {
    fileName: `krillioner-${String(KRILLIONER_DAY)}${withAnswers ? "-answers" : ""}.png`,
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
    hero: withAnswers ? rowsHero(played, colors) : columnsHero(played, colors),
  };
}

/**
 * Seven columns per played mode, no answers.
 *
 * @param played - Finished modes.
 * @param colors - Stage colour per prompt.
 * @returns The hero.
 */
function columnsHero(
  played: ReadonlyArray<KrillionerPlayed>,
  colors: ReadonlyArray<string>,
): ShareHero {
  return {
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
  };
}

/**
 * A numbered row per prompt of each played mode, with the answers.
 *
 * @param played - Finished modes.
 * @param colors - Stage colour per prompt.
 * @returns The hero.
 */
function rowsHero(played: ReadonlyArray<KrillionerPlayed>, colors: ReadonlyArray<string>): ShareHero {
  return {
    groups: played.map((each) => ({
      label: MODE_NAMES[each.mode],
      rows: each.answers.map((answer, index) => rowOf(each.mode, answer, colors[index] ?? "")),
      total: formatRub(bankOf(each.mode, each.answers), NBSP),
    })),
    kind: "krillioner-rows",
    top: TOP_STEP,
  };
}
