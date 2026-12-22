import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { Troix } from "@/components/games/boards/Troix";
import { daySearchSchema } from "@/lib/game/calendar";
import { pageText } from "@/lib/lang";
import { previewMeta } from "@/lib/previews";

const TITLE = "Troix — логическая головоломка с тремя символами";
const DESCRIPTION =
  "Ежедневная головоломка: X, O и I поровну в каждой строке и столбце, без трёх одинаковых подряд.";
const EN_TEXT = {
  description:
    "A daily puzzle: X, O and I equally often in every row and column, never three of a kind in a row.",
  title: "Troix · a logic puzzle with three symbols",
};

function Page(): ReactElement {
  const { day } = Route.useSearch();
  return <Troix key={day ?? "today"} {...(day === undefined ? {} : { requestedDay: day })} />;
}

export const Route = createFileRoute("/troix")({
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
        ...previewMeta("troix"),
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
  validateSearch: daySearchSchema,
});
