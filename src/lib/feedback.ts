import { z } from "zod";

import { callApi } from "@/lib/account/client";

/**
 * Client of the feedback button: `POST /api/feedback` on the games-accounts Worker (its `src/feedback.js`), which
 * checks the Cloudflare Turnstile token and turns the message into a GitHub issue of ImangulovA/imangulov-games.
 */

/** Public Turnstile site key of imangulov.uk; on localhost the always-passing test key. */
export const TURNSTILE_SITEKEY = "0x4AAAAAAGkOG1Xp_p86_SAM";

/** Test key of Cloudflare: always passes, works on any host. */
export const TURNSTILE_TEST_SITEKEY = "1x00000000000000000000AA";

/** Action name the widget reports to Cloudflare. */
export const TURNSTILE_ACTION = "turnstile-spin-v1";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Shortest and longest message the server takes. */
export const TEXT_MIN = 3;
export const TEXT_MAX = 4000;

/** What the player reports. */
export type FeedbackKind = "bug" | "idea";

/** A message as the form sends it. */
export interface FeedbackInput {
  kind: FeedbackKind;
  text: string;
  /** Empty when the player left no address. */
  email: string;
  /** Path of the page the form was opened on. */
  page: string;
  lang: string;
  /** Turnstile token. */
  turnstile: string;
  /** Honeypot: hidden field, people leave it empty. */
  website: string;
}

/** How a send ended. */
export type FeedbackResult =
  | { ok: true; number: number | null }
  | { ok: false; reason: "captcha" | "rate_limited" | "bad_email" | "error" };

const okSchema = z.object({ number: z.number().optional() });
const errorSchema = z.object({ error: z.string() });

/**
 * Sends a message.
 *
 * @param input - The message.
 * @returns Issue number on success, or why it failed.
 */
export async function sendFeedback(input: Readonly<FeedbackInput>): Promise<FeedbackResult> {
  try {
    const reply = await callApi("/feedback", { ...input });
    if (reply.ok) {
      const parsed = okSchema.safeParse(reply.data);
      return { number: parsed.success ? (parsed.data.number ?? null) : null, ok: true };
    }
    const parsed = errorSchema.safeParse(reply.data);
    const code = parsed.success ? parsed.data.error : "";
    if (code === "captcha" || code === "rate_limited" || code === "bad_email") {
      return { ok: false, reason: code };
    }
    return { ok: false, reason: "error" };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/**
 * Site key for the current host: the real one on imangulov.uk, the test one elsewhere (localhost, workers.dev).
 *
 * @param host - `location.hostname`.
 * @returns The site key.
 */
export function sitekeyFor(host: string): string {
  return host === "imangulov.uk" || host.endsWith(".imangulov.uk")
    ? TURNSTILE_SITEKEY
    : TURNSTILE_TEST_SITEKEY;
}

/** The part of the Turnstile API the form uses. */
export interface TurnstileApi {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      language: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string | undefined;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

/**
 * Loads the Turnstile script once.
 *
 * @returns The Turnstile API.
 */
export function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const ready = window.turnstile;
    if (ready !== undefined) {
      resolve(ready);
      return;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.addEventListener("load", () => {
      const api = window.turnstile;
      if (api === undefined) {
        reject(new Error("turnstile missing"));
      } else {
        resolve(api);
      }
    });
    script.addEventListener("error", () => {
      loading = null;
      reject(new Error("turnstile failed to load"));
    });
    document.head.append(script);
  });
  return loading;
}
