import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { FriendsPage } from "@/components/account/FriendsPage";

const TITLE = "Друзья — Игры дня";
const DESCRIPTION = "Друзья и заявки в друзья в ежедневных играх.";

/** The optional `invite` parameter of an invite link; anything else is ignored. */
const inviteParam = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/u);
const searchSchema = z
  .object({ invite: z.unknown().optional() })
  .transform(({ invite }): { invite?: string } => {
    const parsed = inviteParam.safeParse(invite);
    return parsed.success ? { invite: parsed.data } : {};
  });

function FriendsRoute(): ReactElement {
  const { invite } = Route.useSearch();
  return <FriendsPage invite={invite} />;
}

// Not /friends: that path belongs to the old site's /friends/ page (invite links), which the
// imangulov-uk proxy would hand to this app as soon as it had a /friends route.
export const Route = createFileRoute("/u/friends")({
  component: FriendsRoute,
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: TITLE },
      { content: DESCRIPTION, name: "description" },
      { content: "noindex", name: "robots" },
      { content: TITLE, property: "og:title" },
      { content: DESCRIPTION, property: "og:description" },
      { content: "website", property: "og:type" },
      { content: "summary", name: "twitter:card" },
    ],
  }),
});
