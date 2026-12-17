import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { useLang } from "@/hooks/use-lang";

const TEN = 10;
const HUNDRED = 100;
const FEW_MAX = 4;
const TEENS_MIN = 12;
const TEENS_MAX = 14;
const ELEVEN = 11;

/**
 * Picks the Russian plural of «день».
 *
 * @param count - Number of days.
 * @returns день, дня or дней.
 */
export function daysWord(count: number): string {
  const lastDigit = count % TEN;
  const lastTwo = count % HUNDRED;
  if (lastDigit === 1 && lastTwo !== ELEVEN) {
    return "день";
  }
  if (lastDigit >= 2 && lastDigit <= FEW_MAX && (lastTwo < TEENS_MIN || lastTwo > TEENS_MAX)) {
    return "дня";
  }
  return "дней";
}

export interface SignInPromptProps {
  /** Distinct days the player has played. */
  days: number;
  /** Opens sign-in. */
  onSignIn: () => void;
  /** Hides the invitation for a week. */
  onLater: () => void;
}

/**
 * Soft invitation to sign in, shown on the results screen from the third played day.
 *
 * @param props - Prompt props.
 * @returns The invitation.
 */
export function SignInPrompt(props: SignInPromptProps): ReactElement {
  const { days, onSignIn, onLater } = props;
  const en = useLang().lang === "en";
  return (
    <section className="kr-card" aria-labelledby="signin-prompt-title">
      <h3 id="signin-prompt-title" className="kr-card__title">
        {en
          ? `You have played ${String(days)} ${days === 1 ? "day" : "days"}`
          : `Вы играете уже ${String(days)} ${daysWord(days)}`}
      </h3>
      <p className="pb-body">
        {en
          ? "Sign in to keep your progress and streaks and to have them on all your devices."
          : "Войдите, чтобы прогресс и серии не пропали и были на всех ваших устройствах."}
      </p>
      <div className="kr-row">
        <Button variant="secondary" className="kr-solid" onClick={onSignIn}>
          {en ? "Sign in" : "Войти"}
        </Button>
        <Button variant="ghost" onClick={onLater}>
          {en ? "Later" : "Позже"}
        </Button>
      </div>
    </section>
  );
}
