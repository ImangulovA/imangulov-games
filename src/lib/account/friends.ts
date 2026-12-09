import { z } from "zod";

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
  profile: z.object({ id: z.string(), name: z.string() }),
  state: relationSchema,
  stats: z.array(gameStatsSchema),
});
const personSchema = z.object({ id: z.string(), name: z.string(), profile: z.boolean() });
const friendsSchema = z.object({
  friends: z.array(personSchema),
  incoming: z.array(personSchema),
  outgoing: z.array(personSchema),
});
const stateSchema = z.object({ state: relationSchema });

/** A player's averages in one game (games-accounts `src/stats.js`). */
export type GameStats = z.infer<typeof gameStatsSchema>;
/** A profile as the API sends it. */
export type Profile = z.infer<typeof profileSchema>;
/** A player in the friend lists. */
export type Person = z.infer<typeof personSchema>;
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
