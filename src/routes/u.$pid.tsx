import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { ProfilePage } from "@/components/account/ProfilePage";

const TITLE = "Профиль игрока — Игры дня";
const DESCRIPTION = "Статистика игрока в ежедневных играх: сыгранные дни, время и очки.";

function ProfileRoute(): ReactElement {
  const { pid } = Route.useParams();
  return <ProfilePage key={pid} pid={pid} />;
}

// /u/<public id>: the new-design profile. The old site's /u/?id= page lives at /u/ on GitHub Pages; the
// imangulov-uk proxy sends /u/ there because this app has no /u route.
export const Route = createFileRoute("/u/$pid")({
  component: ProfileRoute,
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
