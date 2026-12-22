import { createFileRoute } from "@tanstack/react-router";

import { StatsPage } from "@/components/game/StatsPage";
import { previewMeta } from "@/lib/previews";

const TITLE = "Статистика — Которыб";
const DESCRIPTION = "Ваша статистика в Которыбе: серии, средний результат, лучшие и худшие дни.";

export const Route = createFileRoute("/kotoryb/stats")({
  component: StatsPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      ...previewMeta("kotoryb"),
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
