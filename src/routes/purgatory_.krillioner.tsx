import { createFileRoute } from "@tanstack/react-router";

import { Krillioner } from "@/components/games/krillioner/Krillioner";
import { pageText } from "@/lib/lang";

const RU_TEXT = {
  description: "Назовите ответ, который дают редко: чем меньше игроков так ответили, тем больше денег.",
  title: "Кто хочет стать криллионером? · Чистилище",
};
const EN_TEXT = {
  description: "Give an answer few people give: the fewer players say the same, the more money it pays.",
  title: "Who Wants to Be a Krillioner? · Purgatory",
};

export const Route = createFileRoute("/purgatory_/krillioner")({
  component: Krillioner,
  head: ({ match }) => {
    const text = pageText(match.context.storedLang, RU_TEXT, EN_TEXT);
    return {
      meta: [
        { title: text.title },
        { content: text.description, name: "description" },
        { content: "noindex", name: "robots" },
      ],
    };
  },
});
