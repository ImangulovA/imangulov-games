import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { MyStatsPage } from "@/components/account/MyStatsPage";
import { pageText } from "@/lib/lang";

const TITLE = "Моя статистика — Игры дня";
const DESCRIPTION = "Сыгранные дни, серии и время по всем ежедневным играм.";
const EN_TEXT = {
  description: "Days played, streaks and time in all the daily games.",
  title: "My stats · Daily games",
};

function StatsRoute(): ReactElement {
  return <MyStatsPage />;
}

export const Route = createFileRoute("/u/stats")({
  component: StatsRoute,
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
        { content: "noindex", name: "robots" },
        { content: text.title, property: "og:title" },
        { content: text.description, property: "og:description" },
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
});
