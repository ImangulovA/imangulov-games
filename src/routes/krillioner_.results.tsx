import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { KrillionerResults } from "@/components/games/krillioner/KrillionerResults";
import { daySearchSchema } from "@/lib/game/calendar";
import type { Mode } from "@/lib/games/krillioner";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const RU_TEXT = {
  description: "Результаты игроков за день: места и суммы в обоих режимах.",
  title: "Таблица дня · Кто хочет стать криллионером?",
};
const EN_TEXT = {
  description: "Players' results for the day: places and money in both modes.",
  title: "Daily leaderboard · Who Wants to Be a Krillioner?",
};

/** Search of the tables page: the day (today when left out) and the mode («Самый редкий» when left out). */
interface ResultsSearch {
  day?: number;
  mode?: Mode;
}

/**
 * Reads the search of the address; unknown values are dropped.
 *
 * @param raw - Search as it came.
 * @param raw.day - Day index.
 * @param raw.mode - Mode.
 * @returns The search.
 */
function searchOf(raw: { day?: unknown; mode?: unknown }): ResultsSearch {
  const search: ResultsSearch = daySearchSchema.parse({ day: raw.day });
  if (raw.mode === "rare" || raw.mode === "common") {
    search.mode = raw.mode;
  }
  return search;
}

const searchSchema = z
  .object({ day: z.unknown().optional(), mode: z.unknown().optional() })
  .transform(searchOf);

function ResultsRoute(): ReactElement {
  const { day, mode } = Route.useSearch();
  return <KrillionerResults key={day ?? "today"} requestedDay={day} mode={mode ?? "rare"} />;
}

export const Route = createFileRoute("/krillioner_/results")({
  component: ResultsRoute,
  head: ({ match }) => {
    const text = pageText(match.context.storedLang, RU_TEXT, EN_TEXT);
    return {
      meta: [
        { title: text.title },
        { content: text.description, name: "description" },
        ...previewMeta("krillioner"),
      ],
    };
  },
  validateSearch: searchSchema,
});
