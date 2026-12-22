import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";
import { previewMeta } from "@/lib/previews";

const TITLE = "Таблица дня — Акросстих";
const DESCRIPTION = "Результаты игроков за день: места, очки и время.";

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <GameResults
      key={day ?? "today"}
      game="akrosstih"
      route="/acrosstikh/results"
      gameRoute="/acrosstikh"
      requestedDay={day}
    />
  );
}

export const Route = createFileRoute("/acrosstikh_/results")({
  component: ResultsRoute,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      ...previewMeta("acrosstikh"),
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
  validateSearch: daySearchSchema,
});
