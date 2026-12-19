import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Nurikabe } from "@/components/games/boards/Nurikabe";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Нурикаби · закрасьте стену вокруг островов";
const DESCRIPTION =
  "Ежедневная головоломка: закрасьте одну связную стену так, чтобы вокруг каждого числа остался остров такого же размера.";
const EN_TEXT = {
  description:
    "A daily puzzle: paint one connected wall so that each number keeps an island of the same size.",
  title: "Nurikabe · paint the wall around the islands",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Nurikabe key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/nurikabe")({
  component: Page,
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
  validateSearch: daySearchSchema,
});
