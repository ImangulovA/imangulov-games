import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Akari } from "@/components/games/boards/Akari";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Akari: осветите всё поле лампочками";
const DESCRIPTION =
  "Ежедневная головоломка: поставьте лампочки так, чтобы осветить все белые клетки; лампочки не освещают друг друга, числа говорят, сколько лампочек рядом.";
const EN_TEXT = {
  description:
    "A daily puzzle: place bulbs so every white cell is lit; no bulb lights another, and the numbers say how many bulbs stand next to them.",
  title: "Akari · light the whole board with bulbs",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Akari key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/akari")({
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
