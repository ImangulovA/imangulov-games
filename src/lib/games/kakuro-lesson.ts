import { z } from "zod";

import data from "@/lib/games/kakuro-lesson.json";
import type { KakuroTarget, Lesson, Step } from "@/lib/tutorial";

const clueSchema = z.object({ down: z.number().nullable(), right: z.number().nullable() });

const targetSchema = z.object({
  ask: z.string().optional(),
  ask_en: z.string().optional(),
  c: z.number().int(),
  clash: z.boolean().optional(),
  d: z.number().int(),
  probe: z.boolean().optional(),
  r: z.number().int(),
  reset: z.boolean().optional(),
  why: z.string(),
  why_en: z.string(),
});

const stepSchema = z.object({
  cells: z.array(z.array(z.union([z.null(), z.literal(0), clueSchema]))),
  givens: z.array(z.tuple([z.number().int(), z.number().int(), z.number().int()])),
  intro: z.string(),
  intro_en: z.string(),
  marks: z.record(z.string(), z.string()),
  targets: z.array(targetSchema),
  title: z.string(),
  title_en: z.string(),
});

/** The sandbox lesson, as `scripts/sync-kakuro-lesson.ts` copies it. */
const lessonSchema = z.object({
  rules: z.array(z.string()),
  rules_en: z.array(z.string()),
  steps: z.array(stepSchema),
});

const LESSON = lessonSchema.parse(data);

/** The sandbox's general prompt and its reply to a wrong digit, used as the step's hint lines. */
const PROMPT = {
  en: "Enter a digit in the highlighted cell.",
  ru: "Впишите цифру в подсвеченную клетку.",
};

function target(each: z.infer<typeof targetSchema>, en: boolean): KakuroTarget {
  const made: KakuroTarget = { c: each.c, d: each.d, r: each.r, why: en ? each.why_en : each.why };
  const ask = en ? each.ask_en : each.ask;
  if (ask !== undefined) {
    made.ask = ask;
  }
  if (each.probe === true) {
    made.probe = true;
  }
  if (each.clash === true) {
    made.clash = true;
  }
  if (each.reset === true) {
    made.reset = true;
  }
  return made;
}

/**
 * The first step: the rules and a solved 2 by 2 board (tester feedback, 2026-12-22: start from the goal).
 *
 * @param en - Whether the step is in English.
 * @returns The step.
 */
function goal(en: boolean): Step {
  return {
    bad: "",
    good: "",
    prompt: en ? "Goal: fill the white cells with digits" : "Цель: заполнить белые клетки цифрами",
    say: "",
    task: {
      caption: en
        ? "A solved board: 1 + 2 = 3 and 3 + 4 = 7 across, 1 + 3 = 4 and 2 + 4 = 6 down."
        : "Решённое поле: 1 + 2 = 3 и 3 + 4 = 7 по строкам, 1 + 3 = 4 и 2 + 4 = 6 по столбцам.",
      example: {
        cells: [
          [null, { down: 4, right: null }, { down: 6, right: null }],
          [{ down: null, right: 3 }, 0, 0],
          [{ down: null, right: 7 }, 0, 0],
        ],
        kind: "kakuro",
        vals: [
          [0, 0, 0],
          [0, 1, 2],
          [0, 3, 4],
        ],
      },
      kind: "goal",
      rules: en ? LESSON.rules_en : LESSON.rules,
    },
  };
}

function lessonIn(en: boolean): Lesson {
  const steps = LESSON.steps.map((step): Step => {
    const targets = step.targets.map((each) => target(each, en));
    return {
      bad: en ? PROMPT.en : PROMPT.ru,
      good: targets.at(-1)?.why ?? "",
      prompt: en ? step.title_en : step.title,
      say: en ? step.intro_en : step.intro,
      task: { cells: step.cells, givens: step.givens, kind: "kakuro", marks: step.marks, targets },
    };
  });
  return { steps: [goal(en), ...steps] };
}

/** The Kakuro lesson in Russian. */
export const KAKURO_LESSON: Lesson = lessonIn(false);

/** The Kakuro lesson in English. */
export const KAKURO_LESSON_EN: Lesson = lessonIn(true);

/** The written rules of Kakuro in Russian, from the sandbox. */
export const KAKURO_RULES: ReadonlyArray<string> = LESSON.rules;

/** The written rules of Kakuro in English, from the sandbox. */
export const KAKURO_RULES_EN: ReadonlyArray<string> = LESSON.rules_en;
