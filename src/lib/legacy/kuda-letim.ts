import { z } from "zod";

import { distanceKm, flightsStateSchema, MAX_FLIGHTS } from "@/lib/games/flights";
import type { Flight, FlightEvent, FlightsState } from "@/lib/games/flights";

import type { LegacyAdapter } from "./games";
import type { LegacyJson, LegacyRecord } from "./storage";

/**
 * Original resume blob (destination_unknown `GameComponent.svelte` `persist()`): `{ events }`, each event
 * `{ g: cityIdx }` for a flight or `{ h: 1 }` for a hint. The original keeps no "gave up" mark in it.
 * A missing list means a fresh game (`saved?.events ? replay : newGame`).
 */
const oldStateSchema = z.looseObject({
  events: z
    .array(z.looseObject({ g: z.number().int().optional(), h: z.number().optional() }))
    .optional(),
});

/** Original result blob (`engine.js` `resultOf`, plus `ms` added by the platform). */
const oldResultSchema = z.looseObject({
  flights: z.number().optional(),
  gaveUp: z.boolean().optional(),
  moves: z.number().optional(),
  won: z.boolean().optional(),
});

function toNewEvents(events: ReadonlyArray<{ g?: number | undefined; h?: number | undefined }>): Array<FlightEvent> {
  const out: Array<FlightEvent> = [];
  for (const event of events) {
    if (event.g !== undefined) {
      out.push({ fly: event.g });
    } else if (event.h !== undefined && event.h !== 0) {
      out.push({ hint: true });
    }
  }
  return out;
}

/**
 * Builds the original `onfinish` blob (`engine.js` `resultOf`, without `ms`) for a finished day.
 *
 * @param state - This app's saved state.
 * @param day - The game replayed from that state.
 * @returns The original result blob.
 */
export function kudaLetimLegacyResult(state: Readonly<FlightsState>, day: Readonly<Flight>): LegacyJson {
  return {
    country: day.mystery.country,
    dists: day.visited.slice(1).map((city) => Math.round(distanceKm(city, day.mystery))),
    flights: day.flights,
    gaveUp: state.gaveUp && !day.won,
    hints: day.hints,
    km: day.km,
    moves: day.flights,
    mystery: day.mystery.name,
    won: day.won,
  };
}

function entryOf(record: Readonly<LegacyRecord>): ReturnType<LegacyAdapter["toEntry"]> {
  const old = oldStateSchema.safeParse(record.state ?? {});
  if (!old.success) {
    return null;
  }
  const events = toNewEvents(old.data.events ?? []);
  const finished = record.finished === true;
  if (!finished) {
    return { finished: false, state: { events, gaveUp: false }, summary: "" };
  }
  const result = oldResultSchema.safeParse(record.result);
  if (!result.success) {
    return null;
  }
  const won = result.data.won === true;
  const gaveUp = !won && result.data.gaveUp === true;
  const flights =
    result.data.flights ?? result.data.moves ?? events.filter((event) => "fly" in event).length;
  return {
    finished: true,
    state: { events, gaveUp },
    summary: won ? `${String(flights)}/${String(MAX_FLIGHTS)}` : "не найден",
  };
}

/**
 * kuda-letim: days of the original app (`GAME.id` `worldplay-ru`). Flights and hints are the same event
 * list in both; only the field names differ.
 */
export const kudaLetimLegacy: LegacyAdapter = {
  game: "kuda-letim",
  legacyId: "worldplay-ru",
  toEntry: entryOf,
  toLegacy: (state, finished, result) => {
    const parsed = flightsStateSchema.safeParse(state);
    if (!parsed.success) {
      return null;
    }
    const events = parsed.data.events.map((event) => ("fly" in event ? { g: event.fly } : { h: 1 }));
    return { result: finished ? result : null, state: { events } };
  },
};
