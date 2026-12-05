/**
 * Which pending migrations execute and which are recorded without running.
 *
 * A database built without a history table (prisma db push, which is how this
 * estate's schemas were built) must not have its whole history replayed. Older
 * migrations are recorded as applied; the current series must actually run,
 * because its objects may genuinely be missing.
 */
export const CURRENT_SERIES_START = "20261117";

export function splitPending(pending, tablesExist) {
  const sorted = [...pending].sort();
  if (!tablesExist) {
    return { baseline: [], remaining: sorted };
  }
  return {
    baseline: sorted.filter((name) => name < CURRENT_SERIES_START),
    remaining: sorted.filter((name) => name >= CURRENT_SERIES_START),
  };
}
