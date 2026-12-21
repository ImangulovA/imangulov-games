import { useEffect, useState } from "react";

import { krillionerToday } from "@/lib/games/krillioner";

/**
 * Today's day of the game, read after mounting: the server's clock is not the player's, so the day is known only in
 * the browser (the other daily games read `now` the same way, `usePlayer`).
 *
 * @returns Day index, or null before mounting.
 */
export function useKrillionerToday(): number | null {
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday(krillionerToday(Date.now()));
  }, []);
  return today;
}
