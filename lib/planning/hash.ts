import { createHash } from "node:crypto";

/**
 * Deterministic hashing for procurement decision artefacts (ADR-0002).
 * Every artefact hash is chained to its parent hash so a child can never be
 * silently detached from the directive it was derived from.
 */

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function artefactHash(
  kind: string,
  payload: unknown,
  parentHash: string | null = null,
): string {
  return sha256Hex(stableStringify({ kind, parentHash: parentHash ?? null, payload }));
}
