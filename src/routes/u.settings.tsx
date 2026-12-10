import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { SettingsPage } from "@/components/account/SettingsPage";

const TITLE = "Настройки — Игры дня";
const DESCRIPTION = "Имя, аватар, способы входа и устройства аккаунта ежедневных игр.";

function SettingsRoute(): ReactElement {
  return <SettingsPage />;
}

export const Route = createFileRoute("/u/settings")({
  component: SettingsRoute,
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
