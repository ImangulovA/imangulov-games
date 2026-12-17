import { createFileRoute } from "@tanstack/react-router";

import { Hub } from "@/components/hub/Hub";
import { pageText } from "@/lib/lang";

const TITLE = "Игры дня — ежедневные головоломки";
const DESCRIPTION =
  "Которыб, Кругозор, Куда летим?, Акросстих и другие игры: по одной новой головоломке в день, серии и история.";
const EN_TEXT = {
  description:
    "Train Tracks, Battleships and Anagram Daily: one new puzzle a day, with streaks and history.",
  title: "Daily games · a new puzzle every day",
};

export const Route = createFileRoute("/")({
  component: Hub,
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
