import { createFileRoute } from "@tanstack/react-router";

import { KrillionerArchive } from "@/components/games/krillioner/KrillionerArchive";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const RU_TEXT = {
  description: "Все дни игры по календарю.",
  title: "Архив · Кто хочет стать криллионером?",
};
const EN_TEXT = {
  description: "Every day of the game on a calendar.",
  title: "Archive · Who Wants to Be a Krillioner?",
};

export const Route = createFileRoute("/krillioner_/archive")({
  component: KrillionerArchive,
  head: ({ match }) => {
    const text = pageText(match.context.storedLang, RU_TEXT, EN_TEXT);
    return {
      meta: [
        { title: text.title },
        { content: text.description, name: "description" },
        ...previewMeta("krillioner"),
      ],
    };
  },
});
