import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { MyStatsPage } from "@/components/account/MyStatsPage";

const TITLE = "Моя статистика — Игры дня";
const DESCRIPTION = "Сыгранные дни, серии и время по всем ежедневным играм.";

function StatsRoute(): ReactElement {
  return <MyStatsPage />;
}

export const Route = createFileRoute("/u/stats")({
  component: StatsRoute,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      { content: "noindex", name: "robots" },
      { content: TITLE, property: "og:title" },
      { content: DESCRIPTION, property: "og:description" },
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
