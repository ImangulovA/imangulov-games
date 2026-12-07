import type { PostHog } from "posthog-js";
import { z } from "zod";

/**
 * Product analytics in PostHog (EU Cloud, project 387482). The token is the public write-only project key.
 * Nothing is stored on the device (`persistence: "memory"`), so no cookie banner is needed: an anonymous visitor
 * is one visit, a signed-in player is followed across visits by the account id. Session recordings mask every
 * input. Only imangulov.uk reports; `VITE_POSTHOG_ANY_HOST=1` lets a local build report for testing.
 */

const TOKEN = "phc_zthcpCWmDxd7bcBzNyZZSRt7C2LNpw8YQNZ47KqQjPt4";
const API_HOST = "https://eu.i.posthog.com";
const PRODUCTION_HOST = "imangulov.uk";
const anyHostSchema = z.literal("1");

/** Properties of one event. */
export type Properties = Readonly<Record<string, string | number | boolean | null>>;

let client: Promise<PostHog | null> | null = null;
let identified: string | null = null;

function allowedHere(): boolean {
  if (typeof location === "undefined") {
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
      api_host: API_HOST,
      capture_pageview: "history_change",
      person_profiles: "identified_only",
      persistence: "memory",
      session_recording: { maskAllInputs: true },
    });
    return posthog;
  } catch {
    return null;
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
