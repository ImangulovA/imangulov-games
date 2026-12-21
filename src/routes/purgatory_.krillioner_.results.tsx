import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Old address of the daily tables from the time the game lived in the purgatory: sends to the new address, keeping the search.
 */
export const Route = createFileRoute("/purgatory_/krillioner_/results")({
  beforeLoad: ({ search }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- TanStack redirects are thrown.
    throw redirect({ replace: true, search, to: "/krillioner/results" });
  },
});
