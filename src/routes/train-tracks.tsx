import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { TrainTracks } from "@/components/games/boards/TrainTracks";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";

const TITLE = "Train Tracks — проложите железную дорогу от входа до выхода";
const DESCRIPTION =
  "Ежедневная головоломка: одна непрерывная дорога, числа у строк и столбцов говорят, сколько в них рельсов.";
const EN_TEXT = {
  description:
    "A daily puzzle: one continuous line; the numbers by the rows and columns say how many rail pieces they hold.",
  title: "Train Tracks · draw one rail line from entrance to exit",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <TrainTracks key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/train-tracks")({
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
