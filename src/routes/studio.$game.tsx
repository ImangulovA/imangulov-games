import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { StudioReview } from "@/components/studio/StudioReview";
import { daySearchSchema } from "@/lib/game/calendar";

const TITLE = "Ревью заданий";

/** Same shape as games-accounts `src/review.js` PACK; anything else is ignored. */
const packParam = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/u);
/** Search of the studio page. */
interface StudioSearch {
  day?: number;
  pack?: string;
}

/** `?pack=` picks a pack (else the newest), `?day=` a day of it (else the first; -1 = candidates). */
const searchSchema = z
  .object({ day: z.unknown().optional(), pack: z.unknown().optional() })
  .transform(({ day, pack }): StudioSearch => {
    const parsed = packParam.safeParse(pack);
    const search: StudioSearch = daySearchSchema.parse({ day });
    if (parsed.success) {
      search.pack = parsed.data;
    }
    return search;
  });

function StudioRoute(): ReactElement {
  const { game } = Route.useParams();
  const { day, pack } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <StudioReview
      game={game}
      packId={pack}
      day={day}
      onPickPack={(id) => {
        void navigate({ params: { game }, search: { pack: id }, to: "/studio/$game" });
      }}
      onPickDay={(id, next) => {
        void navigate({ params: { game }, search: { day: next, pack: id }, to: "/studio/$game" });
      }}
    />
  );
}

// Owner-only: the API answers 401/403 to anyone else, so the page holds no content of its own.
export const Route = createFileRoute("/studio/$game")({
  component: StudioRoute,
  validateSearch: searchSchema,
  head: () => ({
    meta: [{ title: TITLE }, { content: "noindex, nofollow", name: "robots" }],
  }),
});
