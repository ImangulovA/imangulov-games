import { z } from "zod";

import type { Lang } from "@/lib/lang";

/**
 * Player accounts: sign-in state and the calls to the shared accounts API (`games-accounts` Worker, reached
 * at `/api/*` on imangulov.uk). Port of the original games' `platform/account.js` and the hub's
 * `acct/acct.js`; spec: `daily_github_game/docs/plans/accounts.md`, section 0 and 0.1.
 *
 * Same origin, cookie session: page code never sees a token. Every POST carries `X-Acct: 1`. Sign-in
 * state comes only from `GET /api/me`; `acct_user` in localStorage is a display cache shared with the
 * original games, not a credential. Where `/api/me` answers neither 200 nor a JSON 401 (the workers.dev
 * preview, or dev without the accounts Worker), the API counts as missing and no sign-in is shown.
 */

const API = "/api";
const USER_KEY = "acct_user";
const UID_KEY = "acct_uid";
const CURSOR_KEY = /^acct_(?:since|dirty|mark)_/u;
const HOME = "imangulov.uk";
const UNAUTHORIZED = 401;

const userSchema = z.object({
  admin: z.boolean().optional(),
  id: z.union([z.string(), z.number()]).transform(String),
  initial: z.string().optional(),
  name: z.string().nullable().optional(),
});
const meSchema = z.object({
  avatar: z.number().nullable().optional(),
  emailPrefsAskedAt: z.number().nullable().optional(),
  identities: z.array(z.object({ email: z.string().nullable().optional() })).optional(),
  incoming: z.number().optional(),
  publicId: z.string().nullable().optional(),
  user: userSchema,
});
const replySchema = z.json();

/** The signed-in player as the header shows it. */
export interface AccountUser {
  id: string;
  /** Name set in the personal cabinet; may be empty. */
  name: string;
  /** Letter of the avatar circle. */
  initial: string;
  /** The site owner (games-accounts `src/admin.js`). */
  admin: boolean;
}

export interface AccountState {
  /** Whether this host has the accounts API; null until `/api/me` answered. */
  available: boolean | null;
  /** Signed-in player, or null. */
  user: AccountUser | null;
  /** First address among the sign-in methods, once `/api/me` answered. */
  email: string | null;
  /** Public profile id (`/u/<id>`), once `/api/me` answered. */
  publicId: string | null;
  /** Whether the player already answered the email consent dialog; null until `/api/me` answered. */
  emailPrefsAsked: boolean | null;
  /** Version of the player's avatar (`avatarUrl`), null for the letter circle. */
  avatar: number | null;
  /** Friend requests waiting for the player's answer: the badge on the header circle. */
  incoming: number;
}

export interface Reply {
  status: number;
  ok: boolean;
  /** Whether the body was JSON (a missing API answers with an HTML page). */
  json: boolean;
  data: z.infer<typeof replySchema> | null;
}

/** State before anything is known; also the state rendered on the server. */
export const UNKNOWN_ACCOUNT: AccountState = {
  available: null,
  avatar: null,
  email: null,
  emailPrefsAsked: null,
  incoming: 0,
  publicId: null,
  user: null,
};
const SIGNED_OUT: AccountState = { ...UNKNOWN_ACCOUNT, available: true };

let state: AccountState = UNKNOWN_ACCOUNT;
let loaded = false;
const listeners = new Set<() => void>();

/**
 * Reads a localStorage value.
 *
 * @param key - Key.
 * @returns The value, or null when missing or storage is unavailable.
 */
export function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Writes a localStorage value; a full or blocked storage is ignored.
 *
 * @param key - Key.
 * @param value - Value.
 */
export function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Quota or private mode: nothing to keep. */
  }
}

/**
 * Removes a localStorage value.
 *
 * @param key - Key.
 */
export function storageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* Storage unavailable. */
  }
}

/**
 * Lists every localStorage key.
 *
 * @returns Keys.
 */
export function storageKeys(): Array<string> {
  const out: Array<string> = [];
  try {
    const storage = window.localStorage;
    for (let position = 0; position < storage.length; position += 1) {
      const key = storage.key(position);
      if (key !== null) {
        out.push(key);
      }
    }
  } catch {
    /* Storage unavailable. */
  }
  return out;
}

function initialOf(name: string, given: string | undefined): string {
  if (given !== undefined && given !== "") {
    return given;
  }
  return (name.trim().charAt(0) || "?").toUpperCase();
}

function readCachedUser(): AccountUser | null {
  const raw = storageGet(USER_KEY);
  if (raw === null) {
    return null;
  }
  try {
    const parsed = userSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return null;
    }
    const name = parsed.data.name ?? "";
    return {
      admin: parsed.data.admin === true,
      id: parsed.data.id,
      initial: initialOf(name, parsed.data.initial),
      name,
    };
  } catch {
    return null;
  }
}

function emit(next: AccountState): void {
  loaded = true;
  state = next;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Current account state, read from the display cache the first time.
 *
 * @returns State.
 */
export function getAccountState(): AccountState {
  if (!loaded) {
    loaded = true;
    const user = readCachedUser();
    state = user === null ? UNKNOWN_ACCOUNT : { ...SIGNED_OUT, user };
  }
  return state;
}

/**
 * Subscribes to account changes.
 *
 * @param listener - Called after every change.
 * @returns Unsubscribe.
 */
export function subscribeAccount(listener: () => void): () => void {
  listeners.add(listener);
  return (): void => {
    listeners.delete(listener);
  };
}

/** Forgets the sync cursors of every game, so the next sync offers all local days again. */
export function forgetCursors(): void {
  for (const key of storageKeys()) {
    if (CURSOR_KEY.test(key)) {
      storageRemove(key);
    }
  }
}

function cacheUser(user: z.infer<typeof userSchema>): AccountUser {
  if (storageGet(UID_KEY) !== user.id) {
    forgetCursors();
    storageSet(UID_KEY, user.id);
  }
  const name = user.name ?? "";
  const cached: AccountUser = {
    admin: user.admin === true,
    id: user.id,
    initial: initialOf(name, user.initial),
    name,
  };
  const shown = { id: cached.id, initial: cached.initial, name };
  storageSet(USER_KEY, JSON.stringify(cached.admin ? { ...shown, admin: true } : shown));
  return cached;
}

/** Marks the player signed out on this device, keeping every local day. */
export function dropUser(): void {
  storageRemove(USER_KEY);
  emit({ ...getAccountState(), avatar: null, email: null, emailPrefsAsked: null, incoming: 0, publicId: null, user: null });
}

/**
 * Calls the accounts API.
 *
 * @param path - Path after `/api`.
 * @param body - JSON body for a POST; a GET when omitted.
 * @param keepalive - Whether the request may outlive the page.
 * @returns Status and parsed body.
 */
export async function callApi(
  path: string,
  body?: z.infer<typeof replySchema>,
  keepalive = false,
): Promise<Reply> {
  const init: RequestInit =
    body === undefined
      ? { cache: "no-store", credentials: "same-origin" }
      : {
          body: JSON.stringify(body),
          cache: "no-store",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-Acct": "1" },
          keepalive,
          method: "POST",
        };
  const response = await fetch(API + path, init);
  const json = (response.headers.get("content-type") ?? "").includes("json");
  let data: Reply["data"] = null;
  if (json) {
    try {
      const parsed = replySchema.safeParse(await response.json());
      data = parsed.success ? parsed.data : null;
    } catch {
      data = null;
    }
  }
  return { data, json, ok: response.ok, status: response.status };
}

/**
 * Asks the API who is signed in and updates the state. Offline keeps the cached player.
 *
 * @returns The signed-in player, or null.
 */
export async function refreshAccount(): Promise<AccountUser | null> {
  try {
    const reply = await callApi("/me");
    if (reply.status === UNAUTHORIZED && reply.json) {
      storageRemove(USER_KEY);
      emit(SIGNED_OUT);
      return null;
    }
    const parsed = meSchema.safeParse(reply.data);
    if (reply.ok && parsed.success) {
      const user = cacheUser(parsed.data.user);
      const email =
        parsed.data.identities?.find((each) => (each.email ?? "") !== "")?.email ?? null;
      emit({
        available: true,
        avatar: parsed.data.avatar ?? null,
        email,
        emailPrefsAsked:
          parsed.data.emailPrefsAskedAt === undefined
            ? null
            : parsed.data.emailPrefsAskedAt !== null,
        incoming: parsed.data.incoming ?? 0,
        publicId: parsed.data.publicId ?? null,
        user,
      });
      return user;
    }
    if (!reply.json) {
      emit({ ...UNKNOWN_ACCOUNT, available: false });
    }
  } catch {
    /* Offline: keep what the cache said. */
  }
  return getAccountState().user;
}

function here(): string {
  return window.location.href;
}

/**
 * Signs in with Google: a full-page redirect (popups break in in-app browsers), back to this page.
 *
 * @param link - Add Google as a sign-in method of the signed-in player instead.
 */
export function signInWithGoogle(link = false): void {
  window.location.assign(
    `${API}/auth/google/start?return=${encodeURIComponent(here())}${link ? "&link=1" : ""}`,
  );
}

/**
 * Asks for a sign-in link by mail. The API answers ok for any address, so nothing tells whether it has
 * an account.
 *
 * @param email - Address.
 * @param link - Add the address as a sign-in method of the signed-in player instead.
 * @returns Whether the request went through.
 */
export async function sendSignInLink(email: string, link = false): Promise<boolean> {
  try {
    const body = { email, lang: "ru", return: here() };
    return (await callApi("/auth/email/start", link ? { ...body, link: true } : body)).ok;
  } catch {
    return false;
  }
}

/**
 * Changes what the header shows without asking the API again (after an avatar upload or a friend request answer).
 *
 * @param patch - New avatar version and/or waiting requests count.
 */
export function patchAccount(patch: Readonly<Partial<Pick<AccountState, "avatar" | "incoming">>>): void {
  emit({ ...getAccountState(), ...patch });
}

/**
 * Address of a player's avatar picture.
 *
 * @param pid - Public id of the player.
 * @param version - Avatar version from the API.
 * @returns Same-origin address, cached by version.
 */
export function avatarUrl(pid: string, version: number): string {
  return `${API}/avatar?id=${encodeURIComponent(pid)}&v=${String(version)}`;
}

/** Marks the email consent dialog as answered on this device until the next `/api/me`. */
export function markEmailPrefsAsked(): void {
  emit({ ...getAccountState(), emailPrefsAsked: true });
}

/**
 * Signs out this device, or every device; local days stay.
 *
 * @param all - Sign out every device of the account.
 */
export async function signOutAccount(all = false): Promise<void> {
  try {
    await callApi("/logout", all ? { all: true } : {});
  } catch {
    /* Offline: still forget locally. */
  }
  forgetCursors();
  dropUser();
}

/**
 * Address of a page of the original site (personal cabinet, friends): same origin on imangulov.uk,
 * absolute elsewhere.
 *
 * @param path - Path such as `/account/`.
 * @returns Address.
 */
export function siteUrl(path: string): string {
  return window.location.hostname === HOME ? path : `https://${HOME}${path}`;
}

/**
 * The name shown for the player.
 *
 * @param account - Account state.
 * @param lang - Language of the interface, for the neutral word.
 * @returns Name, else the address, else a neutral word.
 */
export function displayName(account: Readonly<AccountState>, lang: Lang = "ru"): string {
  const name = account.user?.name.trim() ?? "";
  if (name !== "") {
    return name;
  }
  return account.email ?? (lang === "en" ? "player" : "игрок");
}
