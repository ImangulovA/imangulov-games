import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Daily leaderboard — Anagram Daily";
const DESCRIPTION = "Players' results in Anagram Daily for the day: places, points and time.";

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <GameResults
      key={day ?? "today"}
      game="anagram-daily"
      route="/anagram-daily/results"
      gameRoute="/anagram-daily"
      requestedDay={day}
    />
  );
}

export const Route = createFileRoute("/anagram-daily_/results")({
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
