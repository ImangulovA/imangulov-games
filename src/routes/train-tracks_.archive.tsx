import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";
import { pageText } from "@/lib/lang";

const TITLE = "Архив — Рельсы-рельсы";
const DESCRIPTION = "Все дни игры по календарю.";
const EN_TEXT = {
  description: "Every day of the game on a calendar.",
  title: "Archive · Train Tracks",
};

function PageRoute(): ReactElement {
  return <GameArchivePage game="train-tracks" />;
}

export const Route = createFileRoute("/train-tracks_/archive")({
  component: PageRoute,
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
        { content: text.title, property: "og:title" },
        { content: text.description, property: "og:description" },
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
});
