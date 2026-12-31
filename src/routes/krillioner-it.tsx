import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { EditionContext } from "@/components/games/krillioner/edition";
import { Krillioner } from "@/components/games/krillioner/Krillioner";
import { daySearchSchema } from "@/lib/game/calendar";
import { KRILLIONER_IT_EDITION } from "@/lib/games/krillioner";
import { itMeta } from "@/components/games/krillioner/it-meta";
import { pageText } from "@/lib/lang";

const RU_TEXT = {
  description:
    "Вопросы про IT, ИИ и данные. Назовите ответ, который дают редко: чем меньше игроков так ответили, тем больше денег.",
  title: KRILLIONER_IT_EDITION.names.ru,
};
const EN_TEXT = {
  description:
    "Questions on IT, AI and data. Give an answer few people give: the fewer players say the same, the more money it pays.",
  title: KRILLIONER_IT_EDITION.names.en,
};

/**
 * The IT Edition on the day of the address: `?day=N` opens a day from the archive, no day opens the newest.
 *
 * @returns The game page.
 */
function GameRoute(): ReactElement {
  const { day } = Route.useSearch();
  return (
    <EditionContext.Provider value={KRILLIONER_IT_EDITION}>
      <Krillioner key={day ?? "today"} requestedDay={day} />
    </EditionContext.Provider>
  );
}

export const Route = createFileRoute("/krillioner-it")({
  component: GameRoute,
  head: ({ match }) => ({
    meta: itMeta(pageText(match.context.storedLang, RU_TEXT, EN_TEXT), EN_TEXT),
  }),
  validateSearch: daySearchSchema,
});
