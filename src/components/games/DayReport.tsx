import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { useAccount } from "@/hooks/use-account";
import { useDayPlace } from "@/hooks/use-results";
import { formatPlayTime } from "@/lib/game/timer";
import { readLegacyDay } from "@/lib/legacy/storage";
import { dayPenaltyMs, dayResultOf } from "@/lib/results/games";
import { placeLine } from "@/lib/results/lead";
import type { ResultsGame } from "@/lib/results/games";

import type { ResultsRoute } from "./GameResults";

const ORDINAL_TEENS = new Set([11, 12, 13]);
const HUNDRED = 100;
const TEN = 10;
const SUFFIXES = new Map([
  [1, "st"],
  [2, "nd"],
  [3, "rd"],
]);

/**
 * English ordinal, as the original anagram's `ordEn`.
 *
 * @param place - Place.
 * @returns Text such as `2nd`.
 */
export function ordinal(place: number): string {
  const suffix = ORDINAL_TEENS.has(place % HUNDRED) ? "th" : (SUFFIXES.get(place % TEN) ?? "th");
  return `${String(place)}${suffix}`;
}

/** Props of {@link DayReport}. */
export interface DayReportProps {
  spec: ResultsGame;
  /** Language of the lines; the table's language when left out. */
  lang?: "ru" | "en";
  day: number;
  /** Play time of the day in ms; nothing is shown when 0 (a day the timer did not see). */
  elapsedMs: number;
  /** The game's table, or null when it has none here. */
  route: ResultsRoute | null;
  /** Whether the day is today. */
  isToday: boolean;
}

/**
 * The end-screen lines the originals show under a finished day: the «время» tile and the place in the table of the
 * day with a link to it (`routes/+page.svelte`, `.place`). The site owner, whose rows some tables hide
 * (games-accounts `OWNER_HIDDEN`), gets the link without a place.
 *
 * @param props - The game, the day and its time.
 * @returns The lines.
 */
export function DayReport(props: DayReportProps): ReactElement {
  const { spec, day, elapsedMs, route, isToday } = props;
  const english = (props.lang ?? spec.lang) === "en";
  const owner = useAccount().user?.admin === true;
  const record = readLegacyDay(spec.legacyId, day);
  const place = useDayPlace(spec.legacyId, day, dayResultOf(spec, record));
  const penaltyMs = dayPenaltyMs(spec, record);
  const placeText = place === null ? null : placeLine(place, english, ordinal);
  return (
    <>
      {elapsedMs > 0 ? (
        <p className="kr-streak">
          {english ? "Time" : "Время"}: <strong>{formatPlayTime(elapsedMs)}</strong>
          {penaltyMs > 0 ? (
            <>
              {" · "}
              {english ? "hints" : "подсказки"}: +{formatPlayTime(penaltyMs)}
              {" · "}
              {english ? "Total" : "Итог"}: <strong>{formatPlayTime(elapsedMs + penaltyMs)}</strong>
            </>
          ) : null}
        </p>
      ) : null}
      {placeText !== null || (owner && route !== null) ? (
        <p className="kr-streak">
          {placeText}
          {placeText !== null && route !== null ? " · " : null}
          {route === null ? null : (
            <Link className="kr-link" to={route} search={isToday ? {} : { day }}>
              {english ? "Daily leaderboard" : "Таблица дня"}
            </Link>
          )}
        </p>
      ) : null}
    </>
  );
}
