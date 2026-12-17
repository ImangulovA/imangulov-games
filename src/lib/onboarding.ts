const HOURS_PER_DAY = 24;
const MS_PER_HOUR = 3_600_000;
const SNOOZE_DAYS = 7;

/** Played days a signed-out player needs before the sign-in invitation appears. */
export const SIGN_IN_PROMPT_MIN_DAYS = 3;
/** How long «Позже» hides the sign-in invitation. */
export const SIGN_IN_PROMPT_SNOOZE_MS = SNOOZE_DAYS * HOURS_PER_DAY * MS_PER_HOUR;

export interface OnboardingInput {
  /** Whether the player is signed in. */
  signedIn: boolean;
  /** Whether the player has already been through the «Как играть» screen. */
  rulesSeen: boolean;
  /** Distinct calendar days with any play, today included. */
  playedDays: number;
  /** When the player pressed «Позже», in ms since epoch, or null. */
  snoozedAt: number | null;
  /** Current time in ms since epoch. */
  now: number;
}

/**
 * «Как играть» opens by itself once, on a newcomer's first visit; later only the Rules button opens it.
 *
 * @param input - The player's onboarding state.
 * @returns Whether to open the rules screen automatically.
 */
export function shouldShowRules(input: OnboardingInput): boolean {
  return !input.rulesSeen && input.playedDays === 0;
}

/**
 * A game's lesson opens by itself once per player: only if it was never shown in this game and the player has
 * no days of it yet (days from the old design or from the account count as played).
 *
 * @param rulesSeen - Whether the lesson of this game was already shown.
 * @param playedDays - Days of this game with any play.
 * @returns Whether to open the lesson automatically.
 */
export function shouldShowGameIntro(rulesSeen: boolean, playedDays: number): boolean {
  return !rulesSeen && playedDays === 0;
}

/**
 * The sign-in invitation is hidden from newcomers: it appears from the third played day, only while signed out,
 * and stays hidden for a week after «Позже».
 *
 * @param input - The player's onboarding state.
 * @returns Whether to show the sign-in invitation.
 */
export function shouldShowSignInPrompt(input: OnboardingInput): boolean {
  if (input.signedIn || input.playedDays < SIGN_IN_PROMPT_MIN_DAYS) {
    return false;
  }
  return input.snoozedAt === null || input.now - input.snoozedAt >= SIGN_IN_PROMPT_SNOOZE_MS;
}

/** localStorage key: the account invitation after a finished day was shown in this browser. */
export const SIGN_UP_NUDGE_KEY = "signup_prompt_seen";

export interface SignUpNudgeInput {
  /** Whether this host has the accounts API (null until known). */
  available: boolean | null;
  /** Whether the player is signed in. */
  signedIn: boolean;
  /** Whether the invitation was already shown in this browser. */
  seen: boolean;
}

/**
 * The account invitation after a finished day: once per browser, only for a player without an account, only where
 * sign-in exists.
 *
 * @param input - The player's state.
 * @returns Whether to show the invitation now.
 */
export function shouldShowSignUpNudge(input: SignUpNudgeInput): boolean {
  return input.available === true && !input.signedIn && !input.seen;
}

/**
 * The email consent dialog: once, for a signed-in player whose account has no answer yet.
 *
 * @param signedIn - Whether the player is signed in.
 * @param asked - Whether the account has an answer; null while unknown.
 * @returns Whether to show the dialog.
 */
export function shouldShowEmailConsent(signedIn: boolean, asked: boolean | null): boolean {
  return signedIn && asked === false;
}

/** Day records the games keep in localStorage, `<game id>_day<N>`: their presence means the browser has played here. */
const PLAYED_KEY = /_day-?\d+$/u;

/**
 * The first-visit language question (Русский / English): only in a browser with no language chosen and no day of any
 * game played; a returning player is not asked and stays on Russian.
 *
 * @param chosen - Whether a language is already stored.
 * @param storageKeys - Keys of this site's localStorage.
 * @returns "ask" to show the question, "ru" to store Russian silently, null when nothing is to be done.
 */
export function languageOnFirstVisit(
  chosen: boolean,
  storageKeys: ReadonlyArray<string>,
): "ask" | "ru" | null {
  if (chosen) {
    return null;
  }
  return storageKeys.some((key) => PLAYED_KEY.test(key)) ? "ru" : "ask";
}
