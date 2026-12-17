import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Battleships } from "@/components/games/boards/Battleships";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Battleships — найдите спрятанный флот";
const DESCRIPTION =
  "Ежедневная головоломка: числа у строк и столбцов подсказывают, где стоят корабли. Решается логикой, без угадывания.";
const EN_TEXT = {
  description: "A daily puzzle: find the hidden fleet from the row and column clues.",
  title: "Battleships · find the hidden fleet",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Battleships key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/battleships")({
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
