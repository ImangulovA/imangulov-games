import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameStatsPage } from "@/components/games/GameStatsPage";
import { previewMeta } from "@/lib/previews";

const TITLE = "Статистика — Кругозор";
const DESCRIPTION = "Ваша статистика: серия, время и счёт по дням.";

function PageRoute(): ReactElement {
  return <GameStatsPage game="krugozor" />;
}

export const Route = createFileRoute("/krugozor_/stats")({
  component: PageRoute,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      ...previewMeta("krugozor"),
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
