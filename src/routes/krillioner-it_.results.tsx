import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { EditionContext } from "@/components/games/krillioner/edition";
import { KrillionerResults } from "@/components/games/krillioner/KrillionerResults";
import { daySearchSchema } from "@/lib/game/calendar";
import type { Mode } from "@/lib/games/krillioner";
import { KRILLIONER_IT_EDITION } from "@/lib/games/krillioner";
import { itMeta } from "@/components/games/krillioner/it-meta";
import { pageText } from "@/lib/lang";

const RU_TEXT = {
  description: "Результаты игроков за день: места и суммы.",
  title: `Таблица дня · ${KRILLIONER_IT_EDITION.names.ru}`,
};
const EN_TEXT = {
  description: "Players' results for the day: places and money.",
  title: `Daily leaderboard · ${KRILLIONER_IT_EDITION.names.en}`,
};

/** Search of the tables page: the day (today when left out); the mode is kept so links share the main edition's shape. */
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
  if (raw.mode === "rare") {
    search.mode = raw.mode;
  }
  return search;
}

const searchSchema = z
  .object({ day: z.unknown().optional(), mode: z.unknown().optional() })
  .transform(searchOf);

/**
 * The IT Edition's table of the day; the edition has the rarest mode only.
 *
 * @returns The tables page.
 */
function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <EditionContext.Provider value={KRILLIONER_IT_EDITION}>
      <KrillionerResults key={day ?? "today"} requestedDay={day} mode="rare" />
    </EditionContext.Provider>
  );
}

export const Route = createFileRoute("/krillioner-it_/results")({
  component: ResultsRoute,
  head: ({ match }) => ({
    meta: itMeta(pageText(match.context.storedLang, RU_TEXT, EN_TEXT), EN_TEXT),
  }),
  validateSearch: searchSchema,
});
