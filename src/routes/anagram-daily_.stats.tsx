import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameStatsPage } from "@/components/games/GameStatsPage";

const TITLE = "Statistics — Anagram Daily";
const DESCRIPTION = "Your stats: streak, times and scores by day.";

function PageRoute(): ReactElement {
  return <GameStatsPage game="anagram-daily" />;
}

export const Route = createFileRoute("/anagram-daily_/stats")({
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
