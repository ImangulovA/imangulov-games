import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";
import { useEffect } from "react";

import { fetchAggregates, submitDayStats } from "@/lib/game/stats-api";
import type { Aggregates } from "@/lib/game/stats-api";
import type { Result } from "@/lib/game/player";
import { cachedPlace, fetchResults, placeOf, submitResult } from "@/lib/results/client";
import type { DayResult, Place, ResultsFilter, ResultsPage } from "@/lib/results/client";

const REREAD_MS = 1200;

/**
 * The player's place on a finished day: sends the day if it was not sent yet, then reads the table.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param result - The finished day, or null while it is not finished.
 * @returns The place, or null when unknown.
 */
export function useDayPlace(
  game: string,
  day: number,
  result: Readonly<DayResult> | null,
): Place | null {
  const query = useQuery({
    enabled: result !== null,
    initialData: () => cachedPlace(game, day) ?? undefined,
    queryFn: () => (result === null ? Promise.resolve(null) : placeOf(game, day, result)),
    queryKey: ["results-place", game, day],
    staleTime: 0,
  });
  return query.data ?? null;
}

/** The table of a day as a page shows it. */
export interface ResultsTable {
  /** Pages read so far; a null page could not be read. */
  data: InfiniteData<ResultsPage | null> | undefined;
  /** Whether the first page could not be read. */
  failed: boolean;
  /** Whether the first page is on its way. */
  loading: boolean;
  /** Reads the next page, or null when there is none. */
  more: (() => void) | null;
}

/**
 * The table of a day, page by page. A finished day not sent yet goes first, as in the original's results page.
 *
 * @param game - Original `GAME.id`.
 * @param day - Day index.
 * @param filter - Who to show.
 * @param result - The player's finished day to send first, or null.
 * @param enabled - Whether the table may be read.
 * @returns Pages, the loader of the next page and the state.
 */
export function useResultsTable(
  game: string,
  day: number,
  filter: ResultsFilter,
  result: Readonly<DayResult> | null,
  enabled: boolean,
): ResultsTable {
  const query = useInfiniteQuery({
    enabled,
    getNextPageParam: (last: ResultsPage | null) => last?.next ?? undefined,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      if (pageParam === 0 && result !== null) {
        await submitResult(game, day, result);
      }
      return fetchResults(game, day, pageParam, filter);
    },
    queryKey: ["results-table", game, day, filter],
  });
  const first = query.data?.pages[0];
  return {
    data: query.data,
    failed: query.isFetched && (first === null || first === undefined),
    loading: query.isPending && enabled,
    more: query.hasNextPage
      ? (): void => {
          void query.fetchNextPage();
        }
      : null,
  };
}

/**
 * Которыб's stats Worker numbers for a finished day; sends the day first and reads again shortly after, so the
 * player's own answers are counted (as the original's `goEnd`).
 *
 * @param day - Day index.
 * @param results - Outcome of each article, or null while the day is not finished.
 * @returns The numbers, or null.
 */
export function useDayAggregates(
  day: number,
  results: ReadonlyArray<Result | null> | null,
): Aggregates | null {
  const client = useQueryClient();
  const query = useQuery({
    enabled: results !== null,
    queryFn: async () => {
      if (results !== null) {
        await submitDayStats(day, results);
      }
      return fetchAggregates([day]);
    },
    queryKey: ["kotoryb-agg-day", day],
  });
  const loaded = query.isFetched;
  useEffect(() => {
    const timer = loaded
      ? window.setTimeout(() => {
          void client.refetchQueries({ queryKey: ["kotoryb-agg-day", day] });
        }, REREAD_MS)
      : null;
    return (): void => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [loaded, client, day]);
  return query.data ?? null;
}

/**
 * Которыб's stats Worker numbers for the player's days.
 *
 * @param days - Day indexes.
 * @returns The numbers, or null.
 */
export function useAggregates(days: ReadonlyArray<number>): Aggregates | null {
  const query = useQuery({
    enabled: days.length > 0,
    queryFn: () => fetchAggregates(days),
    queryKey: ["kotoryb-agg", days.join(",")],
  });
  return query.data ?? null;
}
