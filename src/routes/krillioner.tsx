import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Krillioner } from "@/components/games/krillioner/Krillioner";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const RU_TEXT = {
  description:
    "Назовите ответ, который дают редко: чем меньше игроков так ответили, тем больше денег.",
  title: "Кто хочет стать криллионером?",
};
const EN_TEXT = {
  description:
    "Give an answer few people give: the fewer players say the same, the more money it pays.",
  title: "Who Wants to Be a Krillioner?",
};

/**
 * The game on the day of the address: `?day=N` opens a day from the archive, no day opens the newest.
 *
 * @returns The game page.
 */
function GameRoute(): ReactElement {
  const { day } = Route.useSearch();
  return <Krillioner key={day ?? "today"} requestedDay={day} />;
}

export const Route = createFileRoute("/krillioner")({
  component: GameRoute,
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
  validateSearch: daySearchSchema,
});
