import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { StarBattle } from "@/components/games/boards/StarBattle";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Звёздная битва · звёзды в каждой строке, столбце и области";
const DESCRIPTION =
  "Ежедневная головоломка: по 2 звезды в каждой строке, столбце и области, и никакие две не касаются, даже по диагонали.";
const EN_TEXT = {
  description:
    "A daily puzzle: 2 stars in every row, column and region, and no two touch, even diagonally.",
  title: "Star Battle · stars in every row, column and region",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <StarBattle key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/star-battle")({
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
