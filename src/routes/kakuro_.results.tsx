import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameResults } from "@/components/games/GameResults";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const TITLE = "Таблица дня · Какуро";
const DESCRIPTION = "Результаты игроков за день: места и время.";
const EN_TEXT = {
  description: "Players' results for the day: places and time.",
  title: "Daily leaderboard · Kakuro",
};

function ResultsRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <GameResults
      key={day ?? "today"}
      game="kakuro"
      route="/kakuro/results"
      gameRoute="/kakuro"
      requestedDay={day}
    />
  );
}

export const Route = createFileRoute("/kakuro_/results")({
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
        ...previewMeta("kakuro"),
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
  validateSearch: daySearchSchema,
});
