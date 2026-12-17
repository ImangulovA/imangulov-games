import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { ProfilePage } from "@/components/account/ProfilePage";
import { pageText } from "@/lib/lang";

const TITLE = "Профиль игрока — Игры дня";
const DESCRIPTION = "Статистика игрока в ежедневных играх: сыгранные дни, время и очки.";
const EN_TEXT = {
  description: "A player's stats in the daily games: days played, time and points.",
  title: "Player profile · Daily games",
};

function ProfileRoute(): ReactElement {
  const { pid } = Route.useParams();
  return <ProfilePage key={pid} pid={pid} />;
}

// /u/<public id>: the new-design profile. The old site's /u/?id= page lives at /u/ on GitHub Pages; the
// imangulov-uk proxy sends /u/ there because this app has no /u route.
export const Route = createFileRoute("/u/$pid")({
  component: ProfileRoute,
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
