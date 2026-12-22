import type { PostHog } from "posthog-js";
import { z } from "zod";

import { langFromCookies } from "./lang";
import { shareIdOf } from "./share-link";

/**
 * Product analytics in PostHog (EU Cloud, project 387482). The token is the public write-only project key.
 * A random id lives in localStorage (`persistence: "localStorage"`, no cookies), so a returning visitor is the same
 * person; under the UK statistics exemption (DUAA 2025) this needs a notice and a way out, not consent: the privacy
 * page explains it and the hub footer has the switch ({@link setAnalyticsOff}). A signed-in player is followed by the
 * account id. Every event carries `lang`, the site language from the `ig-lang` cookie (null before the visitor chose
 * one). Session recordings mask every input. Only imangulov.uk reports; `VITE_POSTHOG_ANY_HOST=1` lets a local
 * build report for testing.
 */

const TOKEN = "phc_zthcpCWmDxd7bcBzNyZZSRt7C2LNpw8YQNZ47KqQjPt4";
const API_HOST = "https://eu.i.posthog.com";
/** On imangulov.uk the front door Worker (repo imangulov-uk) forwards /ingest/* to PostHog EU, past tracker blocklists. */
const PROXY_PATH = "/ingest";
const UI_HOST = "https://eu.posthog.com";
const PRODUCTION_HOST = "imangulov.uk";
const anyHostSchema = z.literal("1");
/** localStorage key: "1" when the visitor turned statistics off. */
export const ANALYTICS_OFF_KEY = "ig-analytics-off";

/** Properties of one event. */
export type Properties = Readonly<Record<string, string | number | boolean | null>>;

/** Query string the visit started with, read when the page loads, before any navigation inside the app. */
const ARRIVAL_SEARCH = typeof location === "undefined" ? "" : location.search;

let client: Promise<PostHog | null> | null = null;
let identified: string | null = null;

/**
 * Whether the visitor turned statistics off in this browser.
 *
 * @returns True when off.
 */
export function analyticsOff(): boolean {
  try {
    return localStorage.getItem(ANALYTICS_OFF_KEY) === "1";
  } catch {
    return false;
  }
}

function allowedHere(): boolean {
  if (typeof location === "undefined" || analyticsOff()) {
    return false;
  }
  return (
    location.hostname === PRODUCTION_HOST ||
    anyHostSchema.safeParse(import.meta.env["VITE_POSTHOG_ANY_HOST"]).success
  );
}

async function load(): Promise<PostHog | null> {
  if (!allowedHere()) {
    return null;
  }
  try {
    const { posthog } = await import("posthog-js");
    posthog.init(TOKEN, {
      api_host: location.hostname === PRODUCTION_HOST ? PROXY_PATH : API_HOST,
      before_send: (event) => {
        if (event !== null) {
          event.properties["lang"] = langFromCookies(document.cookie);
        }
        return event;
      },
      capture_pageview: "history_change",
      person_profiles: "identified_only",
      persistence: "localStorage",
      ui_host: UI_HOST,
      session_recording: { maskAllInputs: true },
    });
    noteShareArrival(posthog);
    return posthog;
  } catch {
    return null;
  }
}

/**
 * A visit that came by a shared result link (`?s=<id>`): sends `share_link_opened` and keeps the id on every
 * event of this session as `share_id_in`, so later plays tie back to the share.
 *
 * @param posthog - The started client.
 */
function noteShareArrival(posthog: PostHog): void {
  const shareId = shareIdOf(ARRIVAL_SEARCH);
  if (shareId !== null) {
    posthog.register_for_session({ share_id_in: shareId });
    posthog.capture("share_link_opened", { share_id: shareId });
  }
}

/**
 * Starts PostHog once, in the browser on imangulov.uk only.
 *
 * @returns The client, or null where analytics is off.
 */
export function initAnalytics(): Promise<PostHog | null> {
  client ??= load();
  return client;
}

/**
 * Turns statistics off (or back on) in this browser. Off: PostHog stops sending and forgets its id.
 *
 * @param off - True to stop statistics.
 */
export function setAnalyticsOff(off: boolean): void {
  try {
    if (off) {
      localStorage.setItem(ANALYTICS_OFF_KEY, "1");
    } else {
      localStorage.removeItem(ANALYTICS_OFF_KEY);
    }
  } catch {
    /* Storage is blocked: nothing is kept either way. */
  }
  void switchClient(off);
}

async function switchClient(off: boolean): Promise<void> {
  if (off) {
    const current = client;
    client = Promise.resolve(null);
    const posthog = await current;
    posthog?.opt_out_capturing();
    posthog?.reset();
    return;
  }
  client = null;
  const posthog = await initAnalytics();
  posthog?.opt_in_capturing();
}

/**
 * Remembers the game and day just finished as event properties, so a survey answer after the finish says
 * which day it rates.
 *
 * @param game - Hub game id.
 * @param day - Day index.
 */
export function rememberFinishedDay(game: string, day: number): void {
  void registerDay(game, day);
}

async function registerDay(game: string, day: number): Promise<void> {
  const posthog = await initAnalytics();
  posthog?.register({ finished_day: day, finished_game: game });
}

const variantSchema = z.string();

/**
 * Variant of a PostHog feature flag (an experiment arm) for this visitor. Asking counts the visitor as exposed.
 *
 * @param flag - Flag key.
 * @returns The variant, or null where analytics is off or the flag has no string variant.
 */
export async function flagVariant(flag: string): Promise<string | null> {
  const posthog = await initAnalytics();
  if (posthog === null) {
    return null;
  }
  const loaded = new Promise<void>((resolve) => {
    posthog.onFeatureFlags(() => {
      resolve();
    });
  });
  await loaded;
  const parsed = variantSchema.safeParse(posthog.getFeatureFlag(flag));
  return parsed.success ? parsed.data : null;
}

/**
 * Sends one product event; does nothing where analytics is off.
 *
 * @param event - Event name, snake_case.
 * @param properties - Event properties.
 */
export function track(event: string, properties: Properties = {}): void {
  void send(event, properties);
}

async function send(event: string, properties: Properties): Promise<void> {
  const posthog = await initAnalytics();
  posthog?.capture(event, { ...properties });
}

/**
 * Sends one help event of a day: `hint_used` when the player takes a hint, `answer_revealed` when they open the
 * answers (give up).
 *
 * @param event - Which help.
 * @param game - Hub game id.
 * @param day - Day index, or null when unknown.
 * @param kind - What was opened, in the game's own terms (letter, word, clue, quiz).
 * @param extra - More properties, such as the quiz number.
 */
export function trackHelp(
  event: "hint_used" | "answer_revealed",
  game: string,
  day: number | null,
  kind: string,
  extra: Properties = {},
): void {
  track(event, { ...extra, day, game, kind });
}

/**
 * Ties the visit to the signed-in account, or forgets it after sign-out.
 *
 * @param user - The signed-in player, or null.
 * @param user.id - Account id from games-accounts.
 * @param user.admin - Whether this is the site owner, to filter the owner's own play out of reports.
 */
export function identifyUser(user: Readonly<{ id: string; admin: boolean }> | null): void {
  void applyUser(user);
}

async function applyUser(user: Readonly<{ id: string; admin: boolean }> | null): Promise<void> {
  const posthog = await initAnalytics();
  if (posthog === null) {
    return;
  }
  if (user === null) {
    if (identified !== null) {
      identified = null;
      posthog.reset();
    }
    return;
  }
  if (identified !== user.id) {
    identified = user.id;
    posthog.identify(user.id, { is_owner: user.admin });
  }
  posthog.register({ is_owner: user.admin });
}
