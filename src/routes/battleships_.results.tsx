import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Таблица дня — Морской бой";
const DESCRIPTION = "Результаты игроков за день: места, очки и время.";

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <GameResults
      key={day ?? "today"}
      game="battleships"
      route="/battleships/results"
      gameRoute="/battleships"
      requestedDay={day}
    />
  );
}

export const Route = createFileRoute("/battleships_/results")({
  component: ResultsRoute,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      { content: TITLE, property: "og:title" },
      { content: DESCRIPTION, property: "og:description" },
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
  validateSearch: daySearchSchema,
});
