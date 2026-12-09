import { MAX_SCORE } from "@/lib/games/anagram";
import type { AnagramDay, AnagramState } from "@/lib/games/anagram";
import type { HubGame } from "@/lib/hub/games";

import { daySubtitle, joinNote, leaderLabel, shareLink, timeNote } from "./common";
import type { ShareLang } from "./common";
import type { AnagramCell, ShareCard } from "./types";

const WORDS = {
  en: {
    answer: "Answer",
    checks: "checks",
    clean: "no help",
    clue: "clue",
    gaveUp: "Gave up",
    letters: "letters",
    solved: "Solved",
    word: (n: number) => `Word ${String(n)}`,
    words: "words",
    wrong: "wrong",
  },
  ru: {
    answer: "Ответ",
    checks: "проверки",
    clean: "без подсказок",
    clue: "подсказка",
    gaveUp: "Ответ открыт",
    letters: "буквы",
    solved: "Разгадано",
    word: (n: number) => `Слово ${String(n)}`,
    words: "слова",
    wrong: "ошибки",
  },
};

function sourceCells(length: number, source: Readonly<AnagramState["a"]>): Array<AnagramCell> {
  return Array.from({ length }, (_, index): AnagramCell => {
    if (source.fullReveal || source.revealed.includes(index)) {
      return "opened";
    }
    return source.checkedOk ? "solved" : "empty";
  });
}

function count(label: string, value: number): string {
  return value > 0 ? `${label}: ${String(value)}` : "";
}

/**
 * Counts the help of a finished day in words, the twin of `anagramMarks` without emoji.
 *
 * @param state - Finished state.
 * @param lang - Language of the picture.
 * @returns Text such as «буквы: 2 · подсказка», or the clean / gave-up words.
 */
export function anagramHelp(state: Readonly<AnagramState>, lang: ShareLang): string {
  const words = WORDS[lang];
  if (!state.won) {
    return "";
  }
  const sources = [state.a, state.b];
  const whole = sources.filter((source) => source.fullReveal).length;
  const letters =
    sources
      .filter((source) => !source.fullReveal)
      .reduce((sum, source) => sum + source.revealed.length, 0) + state.revealedFinal.length;
  const help = joinNote([
    count(words.words, whole),
    count(words.letters, letters),
    state.clueRevealed ? words.clue : "",
    count(words.checks, state.checks),
    count(words.wrong, state.wrongGuesses),
  ]);
  return help === "" ? words.clean : help;
}

/**
 * The result picture of a finished anagram day: score and three rows of empty tiles sized to the words, opened
 * places tinted; never a letter.
 *
 * @param input - What the end panel knows.
 * @param input.game - The game (Russian or English).
 * @param input.day - The words of the day, read for their lengths only.
 * @param input.state - What the player did.
 * @param input.dayIndex - Day index.
 * @param input.elapsedMs - Play time, 0 when unknown.
 * @param input.leading - Whether the player tops the table of the day so far.
 * @param input.lang - Language of the picture.
 * @returns The picture's data.
 */
export function anagramCard(input: {
  game: Readonly<HubGame>;
  day: Readonly<AnagramDay>;
  state: Readonly<AnagramState>;
  dayIndex: number;
  elapsedMs: number;
  leading: boolean;
  lang: ShareLang;
}): ShareCard {
  const { game, day, state, dayIndex, elapsedMs, leading, lang } = input;
  const words = WORDS[lang];
  const final = Array.from({ length: day.c.word.length }, (_, index): AnagramCell => {
    if (!state.won) {
      return "lost";
    }
    return state.revealedFinal.includes(index) ? "final" : "solved";
  });
  const score = lang === "en" ? String(state.score) : String(state.score).replace(".", ",");
  return {
    mascot: { game: game.id, mood: state.won ? "good" : "bad" },
    fileName: `${game.id}-${String(dayIndex)}.png`,
    frame: {
      caption: state.won ? words.solved : words.gaveUp,
      headline: `${score} / ${String(MAX_SCORE)}`,
      leaderLabel: leaderLabel(lang),
      leading,
      link: shareLink(game.path),
      note: joinNote([timeNote(elapsedMs, lang), anagramHelp(state, lang)]),
      subtitle: daySubtitle(game.anchor, dayIndex, lang),
      title: game.name,
      tone: state.won ? "ok" : "bad",
    },
    hero: {
      kind: "anagram",
      rows: [
        { cells: sourceCells(day.a.word.length, state.a), label: words.word(1) },
        { cells: sourceCells(day.b.word.length, state.b), label: words.word(2) },
        { cells: final, label: words.answer },
      ],
    },
  };
}
