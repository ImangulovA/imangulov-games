import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { IconMoon, IconSun, IconThemeAuto } from "@/design-system/reading-room/Icons";
import { useLang } from "@/hooks/use-lang";
import { useTheme } from "@/hooks/use-theme";
import { track } from "@/lib/analytics";
import { nextThemeMode } from "@/lib/theme";
import type { ThemeMode } from "@/lib/theme";

const NAMES: Record<"ru" | "en", Record<ThemeMode, string>> = {
  en: { auto: "as on your device", dark: "dark", light: "light" },
  ru: { auto: "как на устройстве", dark: "тёмная", light: "светлая" },
};

/**
 * Header button next to the language switch: shows the current theme and moves to the next one (auto → dark → light).
 *
 * @returns The button.
 */
export function ThemeSwitch(): ReactElement {
  const { mode, choose } = useTheme();
  const { lang } = useLang();
  const next = nextThemeMode(mode);
  const names = NAMES[lang];
  const label =
    lang === "en"
      ? `Theme: ${names[mode]}. Switch to ${names[next]}`
      : `Тема: ${names[mode]}. Переключить: ${names[next]}`;
  return (
    <Button
      variant="icon"
      className="kr-theme"
      aria-label={label}
      title={label}
      onClick={() => {
        choose(next);
        track("theme_chosen", { mode: next });
      }}
    >
      {mode === "dark" ? <IconMoon /> : mode === "light" ? <IconSun /> : <IconThemeAuto />}
    </Button>
  );
}
