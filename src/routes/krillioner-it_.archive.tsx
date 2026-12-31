import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { EditionContext } from "@/components/games/krillioner/edition";
import { KrillionerArchive } from "@/components/games/krillioner/KrillionerArchive";
import { KRILLIONER_IT_EDITION } from "@/lib/games/krillioner";
import { itMeta } from "@/components/games/krillioner/it-meta";
import { pageText } from "@/lib/lang";

const RU_TEXT = {
  description: "Все дни игры по календарю.",
  title: `Архив · ${KRILLIONER_IT_EDITION.names.ru}`,
};
const EN_TEXT = {
  description: "Every day of the game on a calendar.",
  title: `Archive · ${KRILLIONER_IT_EDITION.names.en}`,
};

/**
 * The IT Edition's archive.
 *
 * @returns The archive page.
 */
function ArchiveRoute(): ReactElement {
  return (
    <EditionContext.Provider value={KRILLIONER_IT_EDITION}>
      <KrillionerArchive />
    </EditionContext.Provider>
  );
}

export const Route = createFileRoute("/krillioner-it_/archive")({
  component: ArchiveRoute,
  head: ({ match }) => ({
    meta: itMeta(pageText(match.context.storedLang, RU_TEXT, EN_TEXT), EN_TEXT),
  }),
});
