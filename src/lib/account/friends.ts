import { z } from "zod";

import type { Lang } from "@/lib/lang";

import { callApi } from "./client";

/**
 * Player profiles, friends and the email consent, through the games-accounts Worker (its `README.md` § Friends,
 * public profiles, invite links and § Email consent). Profiles are shown to signed-in visitors only: the API answers
 * 401 to everyone else, and 404 alike for an unknown id and a player who hides from the tables.
 */

/** How the viewer stands with a player. */
export type Relation = "self" | "friends" | "sent" | "incoming" | "none";

const relationSchema = z.enum(["self", "friends", "sent", "incoming", "none"]);
const gameStatsSchema = z.object({
  avgMs: z.number().nullable(),
  avgScore: z.number().nullable(),
  bestMs: z.number().nullable(),
  days: z.number(),
  game: z.string(),
  solved: z.number(),
});
const profileSchema = z.object({
  mine: z.array(gameStatsSchema).nullable(),
  profile: z.object({ id: z.string(), name: z.string(), avatar: z.number().nullable().default(null) }),
  state: relationSchema,
  stats: z.array(gameStatsSchema),
});
const briefSchema = z.object({ first: z.number().nullable(), games: z.number(), solved: z.number() });
const personSchema = z.object({
  /** When the request was sent (requests only). */
  at: z.number().optional(),
  avatar: z.number().nullable().default(null),
  brief: briefSchema.default({ first: null, games: 0, solved: 0 }),
  id: z.string(),
  name: z.string(),
  profile: z.boolean(),
});
const friendGameSchema = z.object({
  game: z.string(),
  lastDate: z.string().nullable(),
  lastDay: z.number().nullable(),
  streak: z.number(),
});
const friendSchema = personSchema.extend({
  games: z.array(friendGameSchema).default([]),
  since: z.number().optional(),
});
const fofSchema = personSchema.extend({
  mutual: z.number(),
  state: relationSchema,
  via: z.array(z.string()),
});
const friendsSchema = z.object({
  fof: z.array(fofSchema).default([]),
  friends: z.array(friendSchema),
  incoming: z.array(personSchema),
  invite: z.string().nullable().optional(),
  outgoing: z.array(personSchema),
});
const stateSchema = z.object({ state: relationSchema });

/** A player's averages in one game (games-accounts `src/stats.js`). */
export type GameStats = z.infer<typeof gameStatsSchema>;
/** A profile as the API sends it. */
export type Profile = z.infer<typeof profileSchema>;
/** A player in the friend lists. */
export type Person = z.infer<typeof personSchema>;
/** A player's short stats in the lists: first finished day (ms), solved days, games played. */
export type Brief = z.infer<typeof briefSchema>;
/** A friend, with streaks per game. */
export type Friend = z.infer<typeof friendSchema>;
/** A friend of a friend. */
export type FriendOfFriend = z.infer<typeof fofSchema>;
/** The viewer's friends and requests. */
export type FriendLists = z.infer<typeof friendsSchema>;

/** What reading a profile gave. */
export type ProfileReply =
  | { kind: "ok"; profile: Profile }
  | { kind: "signed-out" }
  | { kind: "not-found" }
  | { kind: "failed" };

const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const PID = /^[0-9a-f]{16}$/u;

/**
 * Reads a player's profile.
 *
 * @param pid - Public id of the player.
 * @returns The profile, or why there is none.
 */
export async function fetchProfile(pid: string): Promise<ProfileReply> {
  if (!PID.test(pid)) {
    return { kind: "not-found" };
  }
  try {
    const reply = await callApi(`/profile?id=${encodeURIComponent(pid)}`);
    if (reply.status === UNAUTHORIZED && reply.json) {
      return { kind: "signed-out" };
    }
    if (reply.status === NOT_FOUND && reply.json) {
      return { kind: "not-found" };
    }
    const parsed = profileSchema.safeParse(reply.data);
    return reply.ok && parsed.success ? { kind: "ok", profile: parsed.data } : { kind: "failed" };
  } catch {
    return { kind: "failed" };
  }
}

/**
 * Reads the viewer's friends, incoming and outgoing requests.
 *
 * @returns The lists, `signed-out`, or null when they cannot be read.
 */
export async function fetchFriends(): Promise<FriendLists | "signed-out" | null> {
  try {
    const reply = await callApi(`/friends?tz=${String(new Date().getTimezoneOffset())}`);
    if (reply.status === UNAUTHORIZED && reply.json) {
      return "signed-out";
    }
    const parsed = friendsSchema.safeParse(reply.data);
    return reply.ok && parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A friend action of the API. */
export type FriendAction =
  { kind: "request" } | { kind: "respond"; accept: boolean } | { kind: "remove" };

/**
 * Sends a friend request, answers one, or removes a friend or a request.
 *
 * @param pid - Public id of the other player.
 * @param action - What to do.
 * @returns The new relation, or null when it failed.
 */
export async function friendAction(
  pid: string,
  action: Readonly<FriendAction>,
): Promise<Relation | null> {
  const body = action.kind === "respond" ? { accept: action.accept, id: pid } : { id: pid };
  try {
    const reply = await callApi(`/friends/${action.kind}`, body);
    const parsed = stateSchema.safeParse(reply.data);
    return reply.ok && parsed.success ? parsed.data.state : null;
  } catch {
    return null;
  }
}

/** What the player allowed to be mailed about. */
export interface EmailPrefs {
  /** Someone added the player as a friend. */
  friend: boolean;
  /** A new day came out in the player's games. */
  newDay: boolean;
}

/**
 * Saves the email consent, or with null records «Не сейчас» (the dialog is not shown again).
 *
 * @param prefs - What the player allowed, or null for «Не сейчас».
 * @returns Whether the server took it.
 */
export async function saveEmailPrefs(prefs: Readonly<EmailPrefs> | null): Promise<boolean> {
  try {
    const body = prefs === null ? { later: true } : { friend: prefs.friend, newDay: prefs.newDay };
    return (await callApi("/me/email-prefs", body)).ok;
  } catch {
    return false;
  }
}

const INVITE = /^[A-Za-z0-9_-]{16,64}$/u;

/**
 * Reads whose invite link this is.
 *
 * @param token - The `invite` parameter of the link.
 * @returns The inviter's name and the viewer's relation (null when signed out), or null for a bad link.
 */
export async function peekInvite(
  token: string,
): Promise<{ name: string; state: Relation | null } | null> {
  if (!INVITE.test(token)) {
    return null;
  }
  try {
    const reply = await callApi(`/friends/invite?t=${encodeURIComponent(token)}`);
    const parsed = z
      .object({ name: z.string(), state: relationSchema.nullable() })
      .safeParse(reply.data);
    return reply.ok && parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Accepts an invite link: both players become friends at once.
 *
 * @param token - The `invite` parameter of the link.
 * @returns Whether it worked.
 */
export async function acceptInvite(token: string): Promise<boolean> {
  try {
    return (await callApi("/friends/invite/accept", { t: token })).ok;
  } catch {
    return false;
  }
}

/**
 * The invite link of the player.
 *
 * @param token - Invite token from `/api/friends`.
 * @returns Address of the friends page that accepts it.
 */
export function inviteUrl(token: string): string {
  return `https://imangulov.uk/u/friends?invite=${encodeURIComponent(token)}`;
}

/**
 * The text of «Написать настоящим друзьям».
 *
 * @param games - Names of the player's most played games, at most three are used.
 * @param link - The invite link.
 * @param lang - Language of the interface.
 * @returns Text to paste into a messenger.
 */
export function inviteMessage(games: ReadonlyArray<string>, link: string, lang: Lang = "ru"): string {
  if (lang === "en") {
    const names = games.slice(0, 3).map((name) => `"${name}"`);
    const listEn =
      names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;
    const adviceEn = listEn === "" ? "I recommend you play too" : `I recommend you try ${listEn}`;
    return `Hi! I play daily puzzles on imangulov.uk, and ${adviceEn}. Add me as a friend: ${link}`;
  }
  const top = games.slice(0, 3).map((name) => `«${name}»`);
  const list =
    top.length <= 1 ? (top[0] ?? "") : `${top.slice(0, -1).join(", ")} и ${top.at(-1) ?? ""}`;
  const advice = list === "" ? "советую тебе тоже поиграть" : `советую тебе поиграть в ${list}`;
  return `Привет! Я играю в ежедневные паззлы на сайте imangulov.uk, и ${advice}. Добавь меня в друзья: ${link}`;
}
