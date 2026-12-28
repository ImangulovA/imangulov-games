import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { StudioReview } from "@/components/studio/StudioReview";

const TITLE = "Ревью заданий";

/** Same shape as games-accounts `src/review.js` PACK; anything else is ignored. */
const packParam = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/u);
const searchSchema = z
  .object({ pack: z.unknown().optional() })
  .transform(({ pack }): { pack?: string } => {
    const parsed = packParam.safeParse(pack);
    return parsed.success ? { pack: parsed.data } : {};
  });

function StudioRoute(): ReactElement {
  const { game } = Route.useParams();
  const { pack } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <StudioReview
      game={game}
      packId={pack}
      onPickPack={(id) => {
        void navigate({ params: { game }, search: { pack: id }, to: "/studio/$game" });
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
