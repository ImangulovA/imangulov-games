import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AccountPopups } from "../components/game/AccountPopups";
import { useAccount } from "../hooks/use-account";
import { identifyUser } from "../lib/analytics";
import { siteIconHref } from "../lib/site-icon";
import { LanguagePrompt } from "../components/lang/Lang";
import { LangContext, useLang } from "../hooks/use-lang";
import { ThemeContext } from "../hooks/use-theme";
import { hasEnglishPage, langCookie, LANG_COOKIE, langFromCookies, parseLang } from "../lib/lang";
import type { Lang } from "../lib/lang";
import { PREVIEWS, previewMeta } from "../lib/previews";
import {
  parseThemeMode,
  resolveTheme,
  THEME_COOKIE,
  THEME_SCRIPT,
  themeCookie,
  themeModeFromCookies,
} from "../lib/theme";
import type { Theme, ThemeMode } from "../lib/theme";

/** The stored language: from the request's cookie on the server, from `document.cookie` in the browser. */
const storedLang = createIsomorphicFn()
  .server((): Lang | null => parseLang(getCookie(LANG_COOKIE)))
  .client((): Lang | null => langFromCookies(document.cookie));

/** The stored theme mode, read the same way as the language. */
const storedTheme = createIsomorphicFn()
  .server((): ThemeMode => parseThemeMode(getCookie(THEME_COOKIE)))
  .client((): ThemeMode => themeModeFromCookies(document.cookie));

const DARK_QUERY = "(prefers-color-scheme: dark)";

function NotFoundComponent() {
  const { lang } = useLang();
  const en = lang === "en";
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          {en ? "Page not found" : "Страница не найдена"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {en ? "This page does not exist or has moved." : "Такой страницы нет или её перенесли."}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {en ? "Home" : "На главную"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Страница не загрузилась
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Что-то пошло не так. Попробуйте ещё раз или вернитесь на главную.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Попробовать ещё раз
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            На главную
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: () => ({ storedLang: storedLang(), storedTheme: storedTheme() }),
  head: () => ({
    // Fallback for pages without their own tags: the hub's, never a single game's.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Игры дня" },
      { name: "description", content: PREVIEWS.hub.description },
      { name: "author", content: "Амаль Имангулов и Татьяна Придченко" },
      ...previewMeta("hub"),
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { storedLang: stored, storedTheme: themeMode } = Route.useRouteContext();
  // An explicit choice is rendered by the server; for «auto» the head script sets it before the first paint, which
  // is why React must not complain that the attribute differs from the server's markup. Kept from the first render
  // only: after that RootComponent owns the attribute, and a later «auto» here would make React remove it.
  const [serverTheme] = useState(() =>
    themeMode === "auto" ? undefined : resolveTheme(themeMode, false, pathname),
  );
  return (
    <html lang={stored ?? "ru"} data-theme={serverTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
        <link rel="icon" href={siteIconHref(pathname)} type="image/svg+xml" />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, storedLang: stored, storedTheme: firstMode } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [themeMode, setThemeMode] = useState<ThemeMode>(firstMode);
  // Read during the first render in the browser, so «auto» never repaints light for a frame. Nothing in the markup
  // depends on it, so hydration still matches the server.
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia(DARK_QUERY).matches,
  );
  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent): void => {
      setSystemDark(event.matches);
    };
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
    };
  }, []);
  const theme: Theme = resolveTheme(themeMode, systemDark, pathname);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const chooseTheme = useCallback((next: ThemeMode): void => {
    document.cookie = themeCookie(next);
    setThemeMode(next);
  }, []);
  const themeState = useMemo(
    () => ({ choose: chooseTheme, mode: themeMode, theme }),
    [chooseTheme, themeMode, theme],
  );
  const [lang, setLang] = useState<Lang>(stored ?? "ru");
  const [chosen, setChosen] = useState(stored !== null);
  const choose = useCallback(
    (next: Lang): void => {
      document.cookie = langCookie(next);
      document.documentElement.lang = next;
      setLang(next);
      setChosen(true);
      if (next === "en" && !hasEnglishPage(router.state.location.pathname)) {
        void router.navigate({ to: "/" });
      } else {
        // Re-reads the cookie in beforeLoad, so the tab title follows the new language.
        void router.invalidate();
      }
    },
    [router],
  );
  const langState = useMemo(() => ({ choose, chosen, lang }), [choose, chosen, lang]);
  const { user } = useAccount();
  const userId = user?.id ?? null;
  const admin = user?.admin === true;
  useEffect(() => {
    identifyUser(userId === null ? null : { admin, id: userId });
  }, [userId, admin]);

  return (
    <QueryClientProvider client={queryClient}>
      <LangContext.Provider value={langState}>
        <ThemeContext.Provider value={themeState}>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <AccountPopups />
          <LanguagePrompt />
        </ThemeContext.Provider>
      </LangContext.Provider>
    </QueryClientProvider>
  );
}
