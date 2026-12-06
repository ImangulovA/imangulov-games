/**
 * Merge rule for one day of one game (accounts spec, section 6.1). Port of `games-accounts/src/merge.js`,
 * which the Worker and the original games share byte for byte; keep the two in step.
 */

/** What the merge rule reads from a day record; the blob next to it is never looked at. */
export interface SyncMeta {
  finished: boolean;
  finishedAt: number | null;
  updatedAt: number;
}

function newer<T extends SyncMeta>(a: T, b: T): T {
  return b.updatedAt > a.updatedAt ? b : a;
}

/**
 * Picks the record that wins: the finished one; of two finished, the earlier `finishedAt` (first completion
 * is the truth); otherwise the newer `updatedAt`. On a full tie `a` wins, so callers pass the record they
 * already hold as `a`.
 *
 * @param a - Record held now.
 * @param b - Record offered.
 * @returns The winner.
 */
export function pick<T extends SyncMeta>(a: T, b: T): T {
  if (a.finished !== b.finished) {
    return a.finished ? a : b;
  }
  if (a.finished && a.finishedAt !== null && b.finishedAt !== null && a.finishedAt !== b.finishedAt) {
    return b.finishedAt < a.finishedAt ? b : a;
  }
  return newer(a, b);
}
