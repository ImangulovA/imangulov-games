import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const TITLE = "Таблица дня — Морской бой";
const DESCRIPTION = "Результаты игроков за день: места, очки и время.";
const EN_TEXT = {
  description: "Players' results for the day: places, points and time.",
  title: "Daily leaderboard · Battleships",
};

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
        ...previewMeta("battleships"),
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
  validateSearch: daySearchSchema,
});
