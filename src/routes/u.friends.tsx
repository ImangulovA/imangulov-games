import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { z } from "zod";

import { FriendsPage } from "@/components/account/FriendsPage";
import { pageText } from "@/lib/lang";

const TITLE = "Друзья — Игры дня";
const DESCRIPTION = "Друзья и заявки в друзья в ежедневных играх.";
const EN_TEXT = {
  description: "Friends and friend requests in the daily games.",
  title: "Friends · Daily games",
};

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
        { content: "noindex", name: "robots" },
        { content: text.title, property: "og:title" },
        { content: text.description, property: "og:description" },
        { content: "website", property: "og:type" },
        { content: "summary", name: "twitter:card" },
      ],
    };
  },
});
