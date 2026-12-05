/**
 * Canonical serialisation and hashing for payment release records.
 *
 * The hash chain is what makes a release record tamper-evident: every state
 * change appends an event whose hash covers the previous event's hash, so an
 * edited or removed row breaks verification at a known position.
 */

import { createHash } from "node:crypto";

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = sortValue((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function hashEventBody(body: unknown, prevHash: string | null): string {
  return sha256Hex(`${prevHash ?? "GENESIS"}|${canonicalJson(body)}`);
}

export type ChainedEvent = {
  seq: number;
  type: string;
  at: Date;
  hash: string;
  prevHash: string | null;
  body: unknown;
};

export type ChainVerification = { ok: boolean; brokenAtSeq?: number; reason?: string };

/**
 * Recompute a release's event chain. `body` must be the exact event body that
 * was hashed when the event was appended.
 */
export function verifyEventChain(events: ChainedEvent[]): ChainVerification {
  const ordered = [...events].sort((a, b) => a.seq - b.seq);
  let prev: string | null = null;
  for (let i = 0; i < ordered.length; i += 1) {
    const event = ordered[i];
    if (event.seq !== i + 1) return { ok: false, brokenAtSeq: event.seq, reason: "SEQUENCE_GAP" };
    if ((event.prevHash ?? null) !== prev) return { ok: false, brokenAtSeq: event.seq, reason: "PREV_HASH_MISMATCH" };
    const expected = hashEventBody(
      { seq: event.seq, type: event.type, at: event.at.toISOString(), body: event.body },
      prev
    );
    if (expected !== event.hash) return { ok: false, brokenAtSeq: event.seq, reason: "HASH_MISMATCH" };
    prev = event.hash;
  }
  return { ok: true };
}
