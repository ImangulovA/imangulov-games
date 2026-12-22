import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";
import { previewMeta } from "@/lib/previews";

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
      ...previewMeta("anagram-daily"),
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
