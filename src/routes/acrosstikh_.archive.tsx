import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";
import { previewMeta } from "@/lib/previews";

const TITLE = "Архив — Акросстих";
const DESCRIPTION = "Все дни игры по календарю.";

function PageRoute(): ReactElement {
  return <GameArchivePage game="akrosstih" />;
}

export const Route = createFileRoute("/acrosstikh_/archive")({
  component: PageRoute,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      ...previewMeta("acrosstikh"),
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
