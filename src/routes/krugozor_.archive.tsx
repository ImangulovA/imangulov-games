import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";

const TITLE = "Архив — Кругозор";
const DESCRIPTION = "Все дни игры по календарю.";

function PageRoute(): ReactElement {
  return <GameArchivePage game="krugozor" />;
}

export const Route = createFileRoute("/krugozor_/archive")({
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
