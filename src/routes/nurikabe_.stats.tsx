import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameStatsPage } from "@/components/games/GameStatsPage";
import { pageText } from "@/lib/lang";

const TITLE = "Статистика · Нурикаби";
const DESCRIPTION = "Ваша статистика: серия и время по дням.";
const EN_TEXT = {
  description: "Your stats: streak and time by day.",
  title: "Statistics · Nurikabe",
};

function PageRoute(): ReactElement {
  return <GameStatsPage game="nurikabe" />;
}

export const Route = createFileRoute("/nurikabe_/stats")({
  component: PageRoute,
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
});
