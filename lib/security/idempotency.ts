/**
 * Idempotency key claims for financial mutations.
 *
 * This module used to return {valid:true} unconditionally, so every caller
 * believed it was protected when nothing was checking. It now claims the key
 * atomically and stores a fingerprint of the request:
 *   - first use of a key            -> valid, the claim is held for 24 hours
 *   - same key, same request        -> DUPLICATE_REQUEST (the caller must not act twice)
 *   - same key, different amount    -> IDEMPOTENCY_KEY_REUSE (a key never covers two payments)
 *
 * The claim is atomic in Redis (SET NX EX). When Redis is not configured it falls
 * back to an in-process map, which is honest for a single instance and is stated
 * as such rather than pretended to be shared.
 */

import { createHash, randomUUID } from "node:crypto";
import { getRedis } from "@/lib/redis";

export interface IdempotencyResult {
  valid: boolean;
  reason?: "IDEMPOTENCY_KEY_MISSING" | "DUPLICATE_REQUEST" | "IDEMPOTENCY_KEY_REUSE";
  duplicate?: boolean;
  previousResult?: string;
}

const TTL_SECONDS = 24 * 60 * 60;
const memory = new Map<string, { value: string; expiresAt: number }>();

function storageKey(key: string, metadata: { userId: string; action: string }): string {
  return `idem:sec:${metadata.action}:${metadata.userId}:${key}`;
}

function fingerprint(metadata: { userId: string; action: string; amount: number }): string {
  return createHash("sha256")
    .update(`${metadata.action}|${metadata.userId}|${Number(metadata.amount).toFixed(2)}`)
    .digest("hex");
}

export async function validateIdempotencyKey(
  key: string,
  metadata: { userId: string; action: string; amount: number }
): Promise<IdempotencyResult> {
  if (!key || key.trim().length < 8) return { valid: false, reason: "IDEMPOTENCY_KEY_MISSING" };

  const fullKey = storageKey(key, metadata);
  const print = fingerprint(metadata);
  const client = getRedis();

  if (client) {
    try {
      const claimed = await client.set(fullKey, print, "EX", TTL_SECONDS, "NX");
      if (claimed === "OK") return { valid: true };
      const existing = await client.get(fullKey);
      if (existing && existing !== print) return { valid: false, reason: "IDEMPOTENCY_KEY_REUSE" };
      return { valid: false, reason: "DUPLICATE_REQUEST", duplicate: true, previousResult: existing ?? undefined };
    } catch {
      // Redis unreachable: fall through to the in-process claim rather than
      // failing open.
    }
  }

  const now = Date.now();
  for (const [storedKey, entry] of memory) {
    if (entry.expiresAt <= now) memory.delete(storedKey);
  }
  const existing = memory.get(fullKey);
  if (!existing) {
    memory.set(fullKey, { value: print, expiresAt: now + TTL_SECONDS * 1000 });
    return { valid: true };
  }
  if (existing.value !== print) return { valid: false, reason: "IDEMPOTENCY_KEY_REUSE" };
  return { valid: false, reason: "DUPLICATE_REQUEST", duplicate: true, previousResult: existing.value };
}

/**
 * Give the key back when the operation did not happen (a guardrail blocked it
 * for another reason, or the write failed). Without this a blocked attempt
 * would poison the key and the user's retry would look like a duplicate.
 */
export async function releaseIdempotencyKey(
  key: string,
  metadata: { userId: string; action: string; amount: number }
): Promise<void> {
  const fullKey = storageKey(key, metadata);
  const client = getRedis();
  if (client) {
    try {
      await client.del(fullKey);
      return;
    } catch {
      // fall through to the in-process map
    }
  }
  memory.delete(fullKey);
}

/** Test and ops helper: drop the in-process claims. Never called in a request path. */
export function clearIdempotencyMemory(): void {
  memory.clear();
}

export function generateIdempotencyKey(): string {
  return `idem_${randomUUID()}`;
}
