/**
 * Replay protection for funder callbacks.
 *
 * A callback is accepted only when the signature verifies, the event is inside
 * the allowed clock skew, and the (funder, eventId) pair has never been seen.
 * A replayed or stale event is refused without touching release state.
 */

import { sha256Hex, canonicalJson } from "./canonical";
import { DuplicateKeyError } from "./errors";
import type { ReleaseStore } from "./types";

export const DEFAULT_MAX_SKEW_MS = 5 * 60 * 1000;

export type FunderEventInput = {
  funder: string;
  eventId: string;
  eventType: string;
  payload: unknown;
  signatureValid: boolean;
  occurredAt: Date;
  now: Date;
  maxSkewMs?: number;
};

export type GuardResult = { accepted: boolean; duplicate: boolean; reason?: string };

export async function guardFunderEvent(store: ReleaseStore, input: FunderEventInput): Promise<GuardResult> {
  if (!input.signatureValid) return { accepted: false, duplicate: false, reason: "SIGNATURE_INVALID" };
  if (!input.eventId) return { accepted: false, duplicate: false, reason: "EVENT_ID_MISSING" };

  const skew = Math.abs(input.now.getTime() - input.occurredAt.getTime());
  if (skew > (input.maxSkewMs ?? DEFAULT_MAX_SKEW_MS)) {
    return { accepted: false, duplicate: false, reason: "TIMESTAMP_OUTSIDE_WINDOW" };
  }

  if (await store.hasFunderEvent(input.funder, input.eventId)) {
    return { accepted: true, duplicate: true, reason: "ALREADY_PROCESSED" };
  }

  try {
    await store.addFunderEvent({
      funder: input.funder,
      eventId: input.eventId,
      eventType: input.eventType,
      payloadHash: sha256Hex(canonicalJson(input.payload)),
      receivedAt: input.now,
      processedAt: null,
      outcome: null,
    });
  } catch (error) {
    if (error instanceof DuplicateKeyError) return { accepted: true, duplicate: true, reason: "ALREADY_PROCESSED" };
    throw error;
  }

  return { accepted: true, duplicate: false };
}
