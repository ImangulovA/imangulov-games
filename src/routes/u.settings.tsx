import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { SettingsPage } from "@/components/account/SettingsPage";
import { pageText } from "@/lib/lang";

const TITLE = "Настройки — Игры дня";
const DESCRIPTION = "Имя, аватар, способы входа и устройства аккаунта ежедневных игр.";
const EN_TEXT = {
  description: "Name, avatar, sign-in methods and devices of your daily games account.",
  title: "Settings · Daily games",
};

function SettingsRoute(): ReactElement {
  return <SettingsPage />;
}

export const Route = createFileRoute("/u/settings")({
  component: SettingsRoute,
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
