/**
 * The idempotency claim that used to be a false pass.
 *
 * One key, one request, and a key never covers two different amounts.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  clearIdempotencyMemory,
  generateIdempotencyKey,
  releaseIdempotencyKey,
  validateIdempotencyKey,
} from "@/lib/security/idempotency";

const metadata = { userId: "user-1", action: "ORDER_CREATE", amount: 1250.5 };

beforeEach(() => {
  clearIdempotencyMemory();
});

describe("idempotency key claims", () => {
  it("accepts the first use of a key and refuses the second identical request", async () => {
    expect((await validateIdempotencyKey("key-aaaaaaaa", metadata)).valid).toBe(true);
    const second = await validateIdempotencyKey("key-aaaaaaaa", metadata);
    expect(second.valid).toBe(false);
    expect(second.reason).toBe("DUPLICATE_REQUEST");
    expect(second.duplicate).toBe(true);
  });

  it("refuses the same key used for a different amount", async () => {
    await validateIdempotencyKey("key-bbbbbbbb", metadata);
    const reused = await validateIdempotencyKey("key-bbbbbbbb", { ...metadata, amount: 9999 });
    expect(reused.valid).toBe(false);
    expect(reused.reason).toBe("IDEMPOTENCY_KEY_REUSE");
  });

  it("refuses a missing or too-short key instead of passing it", async () => {
    expect((await validateIdempotencyKey("", metadata)).reason).toBe("IDEMPOTENCY_KEY_MISSING");
    expect((await validateIdempotencyKey("short", metadata)).reason).toBe("IDEMPOTENCY_KEY_MISSING");
  });

  it("keeps different users and actions in separate scopes", async () => {
    expect((await validateIdempotencyKey("key-cccccccc", metadata)).valid).toBe(true);
    expect((await validateIdempotencyKey("key-cccccccc", { ...metadata, userId: "user-2" })).valid).toBe(true);
    expect((await validateIdempotencyKey("key-cccccccc", { ...metadata, action: "FACTORING_FUND" })).valid).toBe(true);
  });

  it("gives the key back when the operation did not happen", async () => {
    await validateIdempotencyKey("key-dddddddd", metadata);
    expect((await validateIdempotencyKey("key-dddddddd", metadata)).valid).toBe(false);
    await releaseIdempotencyKey("key-dddddddd", metadata);
    expect((await validateIdempotencyKey("key-dddddddd", metadata)).valid).toBe(true);
  });

  it("generates unique, prefixed keys", () => {
    const keys = new Set(Array.from({ length: 50 }, () => generateIdempotencyKey()));
    expect(keys.size).toBe(50);
    for (const key of keys) {
      expect(key.startsWith("idem_")).toBe(true);
      expect(key.length).toBeGreaterThan(20);
    }
  });
});
