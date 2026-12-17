import { z } from "zod";

import type { Lang } from "@/lib/lang";

import { callApi, patchAccount, refreshAccount } from "./client";

/**
 * The settings page: the whole `GET /api/me` and the calls that change the account, ported from the old personal
 * cabinet (`ImangulovA.github.io/account/index.html`). API: games-accounts `README.md` § Accounts, § Email consent,
 * § Avatars, § Unlink a sign-in method.
 */

const UNAUTHORIZED = 401;
/** Side of the stored avatar in pixels. */
export const AVATAR_SIDE = 160;
const AVATAR_QUALITY = 0.85;
/** The API refuses bigger pictures (`src/avatar.js` `MAX_AVATAR`). */
const AVATAR_MAX_BYTES = 64 * 1024;
const LOWER_QUALITY = 0.6;

const sessionSchema = z.object({
  current: z.boolean(),
  id: z.string(),
  lastSeen: z.number(),
  userAgent: z.string(),
});
const identitySchema = z.object({ email: z.string().nullable(), provider: z.string() });
const meFullSchema = z.object({
  avatar: z.number().nullable(),
  emailPrefs: z.object({ friend: z.boolean(), newDay: z.boolean() }).nullable(),
  hideInResults: z.boolean(),
  identities: z.array(identitySchema),
  publicId: z.string().nullable(),
  sessions: z.array(sessionSchema),
  user: z.object({ name: z.string().nullable().optional() }),
});

/** Everything the settings page shows. */
export type MeFull = z.infer<typeof meFullSchema>;
/** One signed-in device. */
export type DeviceSession = z.infer<typeof sessionSchema>;
/** One sign-in method. */
export type Identity = z.infer<typeof identitySchema>;

/**
 * Reads the account for the settings page.
 *
 * @returns The account, `signed-out`, or null when it cannot be read.
 */
export async function fetchMe(): Promise<MeFull | "signed-out" | null> {
  try {
    const reply = await callApi("/me");
    if (reply.status === UNAUTHORIZED && reply.json) {
      return "signed-out";
    }
    const parsed = meFullSchema.safeParse(reply.data);
    return reply.ok && parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Posts a change and refreshes the header state.
 *
 * @param path - Path after `/api`.
 * @param body - JSON body.
 * @returns The API error code (`last_identity`, `bad_name`...), "failed" offline, or null when it worked.
 */
async function change(path: string, body: Record<string, string | boolean>): Promise<string | null> {
  try {
    const reply = await callApi(path, body);
    if (reply.ok) {
      void refreshAccount();
      return null;
    }
    const parsed = z.object({ error: z.string() }).safeParse(reply.data);
    return parsed.success ? parsed.data.error : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Saves the display name (1..40 characters).
 *
 * @param name - New name.
 * @returns Error code, or null.
 */
export function saveName(name: string): Promise<string | null> {
  return change("/me", { name });
}

/**
 * Hides the player from the results tables and their profile, or shows them again.
 *
 * @param hide - Whether to hide.
 * @returns Error code, or null.
 */
export function saveHidden(hide: boolean): Promise<string | null> {
  return change("/me", { hideInResults: hide });
}

/**
 * Removes a sign-in method.
 *
 * @param provider - `google` or `email`.
 * @returns Error code (`last_identity` when it is the only one), or null.
 */
export function unlinkIdentity(provider: string): Promise<string | null> {
  return change("/identities/unlink", { provider });
}

/**
 * Signs out one device.
 *
 * @param id - Session id.
 * @returns Error code, or null.
 */
export function revokeSession(id: string): Promise<string | null> {
  return change("/sessions/revoke", { id });
}

/**
 * Deletes the account on the server; local days stay.
 *
 * @returns Error code, or null.
 */
export async function deleteAccount(): Promise<string | null> {
  try {
    const reply = await callApi("/delete-account", { confirm: "DELETE" });
    return reply.ok ? null : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Names the browser and system of a device the way the old cabinet did.
 *
 * @param ua - User agent string.
 * @param lang - Language of the interface.
 * @returns For example «Chrome · Windows».
 */
export function deviceLabel(ua: string, lang: Lang = "ru"): string {
  const browser = /YaBrowser/u.test(ua)
    ? lang === "en"
      ? "Yandex Browser"
      : "Яндекс Браузер"
    : /Edg\//u.test(ua)
      ? "Edge"
      : /Firefox\//u.test(ua)
        ? "Firefox"
        : /Chrome\//u.test(ua)
          ? "Chrome"
          : /Safari\//u.test(ua)
            ? "Safari"
            : "";
  const system = /iPhone/u.test(ua)
    ? "iPhone"
    : /iPad/u.test(ua)
      ? "iPad"
      : /Android/u.test(ua)
        ? "Android"
        : /Windows/u.test(ua)
          ? "Windows"
          : /Mac OS X|Macintosh/u.test(ua)
            ? "Mac"
            : /Linux/u.test(ua)
              ? "Linux"
              : "";
  const label = [browser, system].filter((part) => part !== "").join(" · ");
  return label === "" ? ua.slice(0, 40) || (lang === "en" ? "Unknown device" : "Неизвестное устройство") : label;
}

/**
 * Crops a picture to its centre square and scales it to {@link AVATAR_SIDE}, as JPEG.
 *
 * @param file - Any picture the browser can open (JPEG, PNG, WebP, GIF, HEIC on Safari...).
 * @returns Base64 of the JPEG bytes, or null when the file is not a picture the browser can read.
 */
export async function avatarJpeg(file: Blob): Promise<string | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIDE;
  canvas.height = AVATAR_SIDE;
  const context = canvas.getContext("2d");
  if (context === null || side === 0) {
    bitmap.close();
    return null;
  }
  // White under transparent pixels: JPEG has no alpha.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIDE,
    AVATAR_SIDE,
  );
  bitmap.close();
  for (const quality of [AVATAR_QUALITY, LOWER_QUALITY]) {
    const data = canvas.toDataURL("image/jpeg", quality);
    const base64 = data.slice(data.indexOf(",") + 1);
    if (data.startsWith("data:image/jpeg") && (base64.length * 3) / 4 <= AVATAR_MAX_BYTES) {
      return base64;
    }
  }
  return null;
}

/**
 * Uploads a new avatar, or removes it with null.
 *
 * @param file - The picture, or null to go back to the letter.
 * @returns "bad-file" when the picture cannot be read, "failed" when the API refused, or null when it worked.
 */
export async function saveAvatar(file: Blob | null): Promise<"bad-file" | "failed" | null> {
  const jpeg = file === null ? null : await avatarJpeg(file);
  if (file !== null && jpeg === null) {
    return "bad-file";
  }
  const body = jpeg === null ? { remove: true } : { jpeg };
  try {
    const reply = await callApi("/me/avatar", body);
    const parsed = z.object({ avatar: z.number().nullable() }).safeParse(reply.data);
    if (!reply.ok || !parsed.success) {
      return "failed";
    }
    patchAccount({ avatar: parsed.data.avatar });
    return null;
  } catch {
    return "failed";
  }
}
