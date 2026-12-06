import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameStatsPage } from "@/components/games/GameStatsPage";

const TITLE = "Статистика — Акросстих";
const DESCRIPTION = "Ваша статистика: серия, время и счёт по дням.";

function PageRoute(): ReactElement {
  return <GameStatsPage game="akrosstih" />;
}

export const Route = createFileRoute("/acrosstikh_/stats")({
  component: PageRoute,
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
});
