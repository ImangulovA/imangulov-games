import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { GameArchivePage } from "@/components/games/GameArchivePage";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const TITLE = "Архив · Звёздная битва";
const DESCRIPTION = "Все дни игры по календарю.";
const EN_TEXT = {
  description: "Every day of the game on a calendar.",
  title: "Archive · Star Battle",
};

function PageRoute(): ReactElement {
  return <GameArchivePage game="star-battle" />;
}

export const Route = createFileRoute("/star-battle_/archive")({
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
        ...previewMeta("star-battle"),
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
});
