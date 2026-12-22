import { useEffect, useSyncExternalStore } from "react";

import { getAccountState, subscribeAccount, UNKNOWN_ACCOUNT } from "@/lib/account/client";
import type { AccountState } from "@/lib/account/client";
import { SYNCED_EVENT, startAccount } from "@/lib/account/sync";
import {
  KRILLIONER_ACCOUNT_GAMES,
  migrateToAccountRecords,
} from "@/components/games/krillioner/net";
import { LEGACY_ADAPTERS } from "@/lib/legacy";
import { KOTORYB_LEGACY_ID } from "@/lib/legacy/kotoryb";

const ACCOUNT_GAMES = [
  ...LEGACY_ADAPTERS.map((each) => each.legacyId),
  KOTORYB_LEGACY_ID,
  ...KRILLIONER_ACCOUNT_GAMES,
];

function serverState(): AccountState {
  return UNKNOWN_ACCOUNT;
}

/**
 * The player's account; the first page that asks starts the sign-in check and the first sync.
 *
 * @returns Account state.
 */
export function useAccount(): AccountState {
  useEffect(() => {
    migrateToAccountRecords();
    void startAccount(ACCOUNT_GAMES);
  }, []);
  return useSyncExternalStore(subscribeAccount, getAccountState, serverState);
}

/**
 * Calls back after a sync wrote days from the account into this browser.
 *
 * @param onSynced - Reads progress again.
 */
export function useAccountSynced(onSynced: () => void): void {
  useEffect(() => {
    window.addEventListener(SYNCED_EVENT, onSynced);
    return (): void => {
      window.removeEventListener(SYNCED_EVENT, onSynced);
    };
  }, [onSynced]);
}
