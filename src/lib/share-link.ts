import { z } from "zod";

import { LIVE_SITE } from "@/lib/hub/games";

/**
 * Share ids: every copied result text carries a short random id on its links (`?s=<id>`), so a friend who opens
 * the link can be tied to the share that brought them (`result_shared` and `share_link_opened` carry the same
 * `share_id`). The id names the share, not the player.
 */

/** Address parameter that carries the share id. */
export const SHARE_PARAM = "s";
const ID_LENGTH = 6;
const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const idSchema = z.string().regex(/^[a-z0-9]{4,12}$/u);
const LINK = new RegExp(`${LIVE_SITE.replaceAll(".", String.raw`\.`)}[^\\s?#]*`, "gu");

/**
 * A new random share id.
 *
 * @returns Six lowercase letters and digits.
 */
export function newShareId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ID_LENGTH));
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length] ?? "a").join("");
}

/**
 * Adds the share id to every link of the site in a result text; other text stays as it is.
 *
 * @param text - The text to copy.
 * @param id - Share id.
 * @returns The text with `?s=<id>` after each link of the site (the bare site address gets `/` first).
 */
export function tagShareLinks(text: string, id: string): string {
  return text.replaceAll(
    LINK,
    (link) => `${link === LIVE_SITE ? `${link}/` : link}?${SHARE_PARAM}=${id}`,
  );
}

/**
 * The share id in an address's query string.
 *
 * @param search - `location.search`.
 * @returns The id, or null when there is none or it is malformed.
 */
export function shareIdOf(search: string): string | null {
  const parsed = idSchema.safeParse(new URLSearchParams(search).get(SHARE_PARAM));
  return parsed.success ? parsed.data : null;
}
