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

/**
 * Translate legacy SQLite-era migration SQL into PostgreSQL-compatible SQL
 * without editing the historical migration files (their bytes are checksummed
 * in docs/recovery/applied-migration-checksums.json and already applied on the
 * production database).
 *
 * The only legacy idioms present are `DATETIME` (PostgreSQL uses TIMESTAMP)
 * and SQLite `PRAGMA ...` statements (no-ops on PostgreSQL).
 */
export function normalizeSqlForPostgres(sql) {
  return sql
    // CLI stdout accidentally captured as line 1 of one historical migration.
    .replace(/^Loaded Prisma config from prisma\.config\.ts\.\s*$/gm, "")
    .replace(/\bDATETIME\b/g, "TIMESTAMP(3)")
    .replace(/^[ \t]*PRAGMA\b[^;\n]*;?[ \t]*$/gim, "");
}

/** SQLite-only pragma statements are skipped when replaying on PostgreSQL. */
export function shouldSkipStatement(statement) {
  return /^\s*PRAGMA\b/i.test(statement);
}
