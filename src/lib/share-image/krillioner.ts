import {
  bankOf,
  canonicalLabel,
  formatRub,
  KRILLIONER_EDITION,
  MODE_NAMES,
  shortShare,
  signedRub,
  titleOf,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { DoneAnswer, KrillionerDay, KrillionerEdition, Mode } from "@/lib/games/krillioner";
import type { Lang } from "@/lib/lang";

import { leaderLabel, shareLink } from "./common";
import type { KrillionerRow, ShareCard, ShareHero } from "./types";

const NBSP = "\u00A0";
/** A result from this sum on is a good day: the headline turns green. */
const GOOD_BANK = 1_000_000;

const RU_CARD = {
  golden: (count: number, total: number): string =>
    `Золотых ответов: ${String(count)} из ${String(total)}`,
  subtitle: (date: string, index: number): string => `День ${String(index)}, ${date}`,
  timeout: "Время вышло",
};
type CardWords = typeof RU_CARD;
const EN_CARD: CardWords = {
  golden: (count: number, total: number): string =>
    `Golden answers: ${String(count)} of ${String(total)}`,
  subtitle: (date: string, index: number): string => `Day ${String(index)}, ${date}`,
  timeout: "Time's up",
};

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
 * @param label - How the answer is shown.
 * @param lang - Language of the picture.
 * @returns The row.
 */
function rowOf(
  mode: Mode,
  answer: Readonly<DoneAnswer>,
  color: string,
  label: string,
  lang: Lang,
): KrillionerRow {
  const timeout = answer.source === "timeout";
  const share = timeout || answer.share === null ? "" : shortShare(answer.share, lang);
  return {
    answer: timeout ? (lang === "en" ? EN_CARD : RU_CARD).timeout : label,
    color,
    golden: answer.golden,
    share,
    step: answer.step,
    sum: signedRub(mode === "rare" ? "+" : "-", answer.rub, lang),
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
 * @param input.dayIndex - Day index, for the subtitle and the file name.
 * @param input.answers - Whether the picture shows the answers.
 * @param input.day - The day, to show list answers in the picture's language.
 * @param input.lang - Language of the picture; Russian by default.
 * @param input.leading - Whether the player tops the table of the first played mode (the headline's mode).
 * @param input.edition - The edition: name, link and file name; the main one when left out.
 * @returns The picture's data.
 */
export function krillionerCard(input: {
  played: ReadonlyArray<KrillionerPlayed>;
  colors: ReadonlyArray<string>;
  date: string;
  dayIndex: number;
  answers?: boolean;
  day?: Readonly<KrillionerDay>;
  lang?: Lang;
  leading?: boolean;
  edition?: Readonly<KrillionerEdition>;
}): ShareCard {
  const { played, colors, date, day, dayIndex } = input;
  const edition = input.edition ?? KRILLIONER_EDITION;
  const lang = input.lang ?? "ru";
  const words = lang === "en" ? EN_CARD : RU_CARD;
  const withAnswers = input.answers === true;
  const [main] = played;
  const mode = main?.mode ?? "rare";
  const bank = bankOf(mode, main?.answers ?? []);
  const golden = main?.answers.filter((answer) => answer.golden).length ?? 0;
  return {
    fileName: `${edition.id}-${String(dayIndex)}${withAnswers ? "-answers" : ""}.png`,
    frame: {
      caption: titleOf(mode, bank, lang),
      headline: formatRub(bank, NBSP, lang),
      leaderLabel: leaderLabel(lang),
      leading: input.leading === true,
      link: shareLink(edition.path),
      note: golden > 0 ? words.golden(golden, main?.answers.length ?? 0) : "",
      subtitle: words.subtitle(date, dayIndex),
      title: edition.names[lang],
      tone: bank >= GOOD_BANK ? "ok" : "text",
    },
    hero: withAnswers ? rowsHero(played, colors, lang, day) : columnsHero(played, colors, lang),
  };
}

/**
 * Seven columns per played mode, no answers.
 *
 * @param played - Finished modes.
 * @param colors - Stage colour per prompt.
 * @param lang - Language of the picture.
 * @returns The hero.
 */
function columnsHero(
  played: ReadonlyArray<KrillionerPlayed>,
  colors: ReadonlyArray<string>,
  lang: Lang,
): ShareHero {
  return {
    groups: played.map((each) => ({
      columns: each.answers.map((answer, index) => ({
        color: colors[index] ?? "",
        golden: answer.golden,
        step: answer.step,
      })),
      label: MODE_NAMES[lang][each.mode],
      total: formatRub(bankOf(each.mode, each.answers), NBSP, lang),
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
 * @param lang - Language of the picture.
 * @param day - The day, to show list answers in the picture's language.
 * @returns The hero.
 */
function rowsHero(
  played: ReadonlyArray<KrillionerPlayed>,
  colors: ReadonlyArray<string>,
  lang: Lang,
  day: Readonly<KrillionerDay> | undefined,
): ShareHero {
  return {
    groups: played.map((each) => ({
      label: MODE_NAMES[lang][each.mode],
      rows: each.answers.map((answer, index) => {
        const prompt = day?.[each.mode][index];
        const label =
          prompt === undefined ? answer.canonical : canonicalLabel(prompt, answer.canonical, lang);
        return rowOf(each.mode, answer, colors[index] ?? "", label, lang);
      }),
      total: formatRub(bankOf(each.mode, each.answers), NBSP, lang),
    })),
    kind: "krillioner-rows",
    top: TOP_STEP,
  };
}
