/**
 * Release identity: one idempotency key per release, stable across retries.
 *
 * The key is derived, not generated, so a process that crashed after the
 * outbound call can rebuild the same key and reuse it instead of creating a
 * second instruction at the funder.
 */

import { canonicalJson, sha256Hex } from "./canonical";

export type ReleaseKeyInput = { tenantId: string; funder: string; invoiceId: string };

export function deriveIdempotencyKey(input: ReleaseKeyInput): string {
  const material = `${input.tenantId}|${input.funder}|${input.invoiceId}`;
  return `hvrel_${sha256Hex(material).slice(0, 40)}`;
}

/** Hash of the exact instruction payload, so key reuse with a different body is caught. */
export function payloadHash(payload: unknown): string {
  return sha256Hex(canonicalJson(payload));
}
