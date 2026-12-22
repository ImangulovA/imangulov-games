import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameStatsPage } from "@/components/games/GameStatsPage";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const TITLE = "Статистика — Морской бой";
const DESCRIPTION = "Ваша статистика: серия, время и счёт по дням.";
const EN_TEXT = {
  description: "Your stats: streak, time and score by day.",
  title: "Statistics · Battleships",
};

function PageRoute(): ReactElement {
  return <GameStatsPage game="battleships" />;
}

export const Route = createFileRoute("/battleships_/stats")({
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
        ...previewMeta("battleships"),
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
});
