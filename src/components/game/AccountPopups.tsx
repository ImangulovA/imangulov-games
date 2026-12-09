import { useEffect, useState } from "react";
import type { ReactElement } from "react";

import { DAY_FINISHED_EVENT } from "@/hooks/use-day-analytics";
import { useAccount } from "@/hooks/use-account";
import { markEmailPrefsAsked, signOutAccount, storageGet, storageSet } from "@/lib/account/client";
import { saveEmailPrefs } from "@/lib/account/friends";
import type { EmailPrefs } from "@/lib/account/friends";
import { track } from "@/lib/analytics";
import { shouldShowEmailConsent, shouldShowSignUpNudge, SIGN_UP_NUDGE_KEY } from "@/lib/onboarding";

import { AccountDialog, EmailConsentDialog, SignUpNudgeDialog } from "./GameDialogs";

/** Pause after a finish, so the end of the day shows before the invitation. */
const NUDGE_DELAY_MS = 1800;

type Nudge = "closed" | "invite" | "sign-in";

/**
 * Account dialogs that open by themselves, on every page: the email consent for a signed-in player whose account
 * has no answer yet, and the one-time account invitation for a player without one, after a finished day.
 *
 * @returns The dialogs.
 */
export function AccountPopups(): ReactElement {
  const account = useAccount();
  const signedIn = account.user !== null;
  const [nudge, setNudge] = useState<Nudge>("closed");
  const [busy, setBusy] = useState(false);
  const [consentDone, setConsentDone] = useState(false);

  useEffect(() => {
    let timer: number | null = null;
    const onFinished = (): void => {
      const input = {
        available: account.available,
        seen: storageGet(SIGN_UP_NUDGE_KEY) !== null,
        signedIn,
      };
      if (!shouldShowSignUpNudge(input) || timer !== null) {
        return;
      }
      timer = window.setTimeout(() => {
        storageSet(SIGN_UP_NUDGE_KEY, String(Date.now()));
        track("signup_prompt_shown");
        setNudge("invite");
      }, NUDGE_DELAY_MS);
    };
    window.addEventListener(DAY_FINISHED_EVENT, onFinished);
    return (): void => {
      window.removeEventListener(DAY_FINISHED_EVENT, onFinished);
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [account.available, signedIn]);

  const answer = (prefs: EmailPrefs | null): void => {
    setBusy(true);
    void (async (): Promise<void> => {
      const ok = await saveEmailPrefs(prefs);
      setBusy(false);
      setConsentDone(true);
      if (ok) {
        markEmailPrefsAsked();
        if (prefs !== null) {
          track("email_prefs_saved", { friend: prefs.friend, new_day: prefs.newDay });
        }
      }
    })();
  };

  return (
    <>
      <EmailConsentDialog
        open={!consentDone && shouldShowEmailConsent(signedIn, account.emailPrefsAsked)}
        busy={busy}
        onClose={() => {
          answer(null);
        }}
        onLater={() => {
          answer(null);
        }}
        onSave={(prefs) => {
          answer(prefs);
        }}
      />
      <SignUpNudgeDialog
        open={nudge === "invite" && !signedIn}
        onClose={() => {
          setNudge("closed");
        }}
        onSignIn={() => {
          track("signup_prompt_clicked");
          setNudge("sign-in");
        }}
      />
      <AccountDialog
        open={nudge === "sign-in" && !signedIn}
        account={account}
        onClose={() => {
          setNudge("closed");
        }}
        onSignOut={() => {
          void signOutAccount();
        }}
      />
    </>
  );
}
