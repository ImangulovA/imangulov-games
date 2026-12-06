import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";

const TITLE = "Archive — Anagram Daily";
const DESCRIPTION = "Every day of the game, by calendar.";

function PageRoute(): ReactElement {
  return <GameArchivePage game="anagram-daily" />;
}

export const Route = createFileRoute("/anagram-daily_/archive")({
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
