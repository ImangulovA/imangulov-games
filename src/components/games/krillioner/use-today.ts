import { useEffect, useState } from "react";

import { krillionerToday } from "@/lib/games/krillioner";

import { useEdition } from "./edition";

/**
 * Today's day of the page's edition, read after mounting: the server's clock is not the player's, so the day is known
 * only in the browser (the other daily games read `now` the same way, `usePlayer`).
 *
 * @returns Day index, or null before mounting.
 */
export function useKrillionerToday(): number | null {
  const edition = useEdition();
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(krillionerToday(Date.now(), edition));
  }, [edition]);
  return today;
}
