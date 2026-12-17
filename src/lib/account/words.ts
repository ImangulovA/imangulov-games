import type { Lang } from "@/lib/lang";

/** Russian word forms and dates of the account pages. */

const HUNDRED = 100;
const TEN = 10;
const FEW_LOW = 2;
const FEW_HIGH = 4;
const TEENS_LOW = 11;
const TEENS_HIGH = 14;

/**
 * Picks the Russian form for a count: 1 игра, 2 игры, 5 игр.
 *
 * @param count - The number.
 * @param one - Form for 1, 21, 31...
 * @param few - Form for 2-4, 22-24...
 * @param many - Form for 0, 5-20, 25-30...
 * @returns The form.
 */
export function plural(count: number, one: string, few: string, many: string): string {
  const tens = Math.abs(count) % HUNDRED;
  const ones = Math.abs(count) % TEN;
  if (tens >= TEENS_LOW && tens <= TEENS_HIGH) {
    return many;
  }
  if (ones === 1) {
    return one;
  }
  return ones >= FEW_LOW && ones <= FEW_HIGH ? few : many;
}

/**
 * A date as «5 декабря», with the year when it is not the current one.
 *
 * @param ms - Moment in ms since epoch.
 * @param now - Current time.
 * @param lang - Language of the interface: English prints «5 December».
 * @returns The date.
 */
export function shortDate(ms: number, now: number = Date.now(), lang: Lang = "ru"): string {
  const date = new Date(ms);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date
    .toLocaleDateString(lang === "en" ? "en-GB" : "ru-RU", sameYear ? { day: "numeric", month: "long" } : { day: "numeric", month: "long", year: "numeric" })
    .replace(/\s*г\.$/u, "");
}
