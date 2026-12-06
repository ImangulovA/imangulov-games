import { useState } from "react";
import type { ReactElement } from "react";

import { Button } from "@/design-system/reading-room/Button";
import { IconAccount } from "@/design-system/reading-room/Icons";
import { useAccount } from "@/hooks/use-account";
import { displayName, signOutAccount } from "@/lib/account/client";

import { AccountDialog } from "./GameDialogs";

export interface AccountControlProps {
  /** Whether the sign-in window is open. */
  open: boolean;
  /** Opens or closes the sign-in window. */
  onOpenChange: (open: boolean) => void;
}

/**
 * The account button of every header, with its sign-in window. Renders nothing where the accounts API is
 * missing or not yet known (as the original header does), unless a signed-in player is cached.
 *
 * @param props - The window state.
 * @returns The button and its window.
 */
export function AccountControl(props: AccountControlProps): ReactElement | null {
  const { open, onOpenChange } = props;
  const account = useAccount();
  const [announcement, setAnnouncement] = useState("");
  const { user } = account;
  if (user === null && account.available !== true) {
    return null;
  }
  return (
    <>
      <Button
        variant="icon"
        aria-label={user === null ? "Войти" : `Аккаунт: ${displayName(account)}`}
        onClick={() => {
          onOpenChange(true);
        }}
      >
        {user === null ? (
          <IconAccount />
        ) : (
          <span className="kr-avatar" aria-hidden="true">
            {user.initial}
          </span>
        )}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
      <AccountDialog
        open={open}
        onClose={() => {
          onOpenChange(false);
        }}
        account={account}
        onSignOut={() => {
          void (async (): Promise<void> => {
            await signOutAccount();
            onOpenChange(false);
            setAnnouncement("Вы вышли из аккаунта");
          })();
        }}
      />
    </>
  );
}
