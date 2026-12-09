import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { FriendsPage } from "@/components/account/FriendsPage";

const TITLE = "Друзья — Игры дня";
const DESCRIPTION = "Друзья и заявки в друзья в ежедневных играх.";

function FriendsRoute(): ReactElement {
  return <FriendsPage />;
}

// Not /friends: that path belongs to the old site's /friends/ page (invite links), which the
// imangulov-uk proxy would hand to this app as soon as it had a /friends route.
export const Route = createFileRoute("/u/friends")({
  component: FriendsRoute,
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
