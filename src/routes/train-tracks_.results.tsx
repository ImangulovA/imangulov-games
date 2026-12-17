import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Таблица дня — Рельсы-рельсы";
const DESCRIPTION = "Результаты игроков за день: места, очки и время.";
const EN_TEXT = {
  description: "Players' results for the day: places, points and time.",
  title: "Daily leaderboard · Train Tracks",
};

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <GameResults
      key={day ?? "today"}
      game="train-tracks"
      route="/train-tracks/results"
      gameRoute="/train-tracks"
      requestedDay={day}
    />
  );
}

export const Route = createFileRoute("/train-tracks_/results")({
  component: ResultsRoute,
  head: ({ match }) => {
    const text = pageText(
      match.context.storedLang,
      { description: DESCRIPTION, title: TITLE },
      EN_TEXT,
    );
    return {
      meta: [
        { title: text.title },
        { content: text.description, name: "description" },
        { content: text.title, property: "og:title" },
        { content: text.description, property: "og:description" },
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
  validateSearch: daySearchSchema,
});
