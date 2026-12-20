import { createFileRoute } from "@tanstack/react-router";

import { Krillioner } from "@/components/games/krillioner/Krillioner";

const TITLE = "Кто хочет стать криллионером? · Чистилище";

export const Route = createFileRoute("/purgatory_/krillioner")({
  component: Krillioner,
  head: () => ({
    meta: [{ title: TITLE }, { content: "noindex", name: "robots" }],
  }),
});
