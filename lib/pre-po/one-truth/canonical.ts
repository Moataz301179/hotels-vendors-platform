/**
 * Canonical JSON + SHA-256 for one-truth freeze/replay.
 * No Date.now, no RNG, sorted keys, fixed number formatting.
 */

import { createHash } from "node:crypto";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Recursively sort object keys; arrays keep order (caller must sort if needed). */
export function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    if (typeof value === "number") {
      if (!Number.isFinite(value)) {
        throw new Error("NON_FINITE_NUMBER");
      }
      // Fixed precision for floats that sneak in; prefer integers in domain types.
      return Number.isInteger(value) ? value : Math.round(value * 1e6) / 1e6;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (!isPlainObject(value)) {
    throw new Error("UNSUPPORTED_OBJECT");
  }
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    out[key] = canonicalize(value[key]);
  }
  return out;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function sha256Hex(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex");
}
