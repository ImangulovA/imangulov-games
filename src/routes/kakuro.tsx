import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Kakuro } from "@/components/games/boards/Kakuro";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Какуро · кроссворд из цифр: суммы без повторов";
const DESCRIPTION =
  "Ежедневная головоломка: впишите цифры от 1 до 9 так, чтобы каждое слово давало свою сумму и цифры в нём не повторялись.";
const EN_TEXT = {
  description:
    "A daily puzzle: enter digits 1 to 9 so that every run adds up to its sum, with no digit repeated inside a run.",
  title: "Kakuro · a crossword of digits: sums with no repeats",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Kakuro key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/kakuro")({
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
