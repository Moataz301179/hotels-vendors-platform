/**
 * Solver Layer B1a — publisher log keys.
 *
 * The logical key is `tenantId|category|sku|publisherSlug`. It is stored only
 * as a SHA-256 digest (no supplier identity, no source URL). A second digest of
 * the row content is the uniqueness backstop: two writers racing on the same
 * logical key cannot both insert, even if the advisory lock is lost.
 *
 * The advisory lock is a transaction-scoped Postgres lock. Callers MUST pass a
 * transaction client and keep the transaction open until all rows are written.
 */

import { createHash } from "node:crypto";

export type PublisherLogKeyInput = {
  tenantId: string;
  category: string;
  sku: string;
  publisherSlug: string;
};

export type PublisherLogKeyRecord = PublisherLogKeyInput & {
  keyHash: string;
  rowHash: string;
};

export type LogKeyTx = {
  $executeRawUnsafe: (query: string, ...values: unknown[]) => Promise<unknown>;
  publisherLogKey: {
    findUnique: (args: { where: { keyHash: string } }) => Promise<PublisherLogKeyRecord | null>;
    create: (args: { data: PublisherLogKeyRecord }) => Promise<PublisherLogKeyRecord>;
  };
};

/** Stable storage digest of the logical key. */
export function computeKeyHash(input: PublisherLogKeyInput): string {
  return createHash("sha256")
    .update(`${input.tenantId}|${input.category}|${input.sku}|${input.publisherSlug}`)
    .digest("hex");
}

/** Independent row-content digest used as the idempotency backstop. */
export function computeRowHash(input: PublisherLogKeyInput, rowContent: string): string {
  return createHash("sha256")
    .update(`${computeKeyHash(input)}|${rowContent}`)
    .digest("hex");
}

/** 60-bit signed-safe advisory lock key derived from the logical key hash. */
export function advisoryLockKey(keyHash: string): bigint {
  return BigInt(`0x${keyHash.slice(0, 15)}`);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

/**
 * Idempotently register a publisher log key inside an open transaction.
 * Returns `created: false` when the key already existed (rerun) or when a
 * concurrent writer won the unique backstop.
 */
export async function insertPublisherLogKey(
  tx: LogKeyTx,
  input: PublisherLogKeyInput,
  rowContent: string
): Promise<{ record: PublisherLogKeyRecord; created: boolean }> {
  const keyHash = computeKeyHash(input);
  const rowHash = computeRowHash(input, rowContent);

  await tx.$executeRawUnsafe(
    "SELECT pg_advisory_xact_lock($1::bigint)",
    advisoryLockKey(keyHash)
  );

  const existing = await tx.publisherLogKey.findUnique({ where: { keyHash } });
  if (existing) return { record: existing, created: false };

  try {
    const record = await tx.publisherLogKey.create({
      data: { ...input, keyHash, rowHash },
    });
    return { record, created: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const winner = await tx.publisherLogKey.findUnique({ where: { keyHash } });
      if (winner) return { record: winner, created: false };
    }
    throw error;
  }
}
