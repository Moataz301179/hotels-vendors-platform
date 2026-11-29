import { createHash } from "node:crypto";

import { ErpIdempotencyConflictError } from "./errors";
import { ERP_CONTRACT_VERSION } from "./types";
import type { ErpConnectorId, ErpOperation } from "./types";

export const ERP_IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

export interface ErpIdempotencyInput {
  tenantId: string;
  operation: ErpOperation;
  connector: ErpConnectorId;
  idempotencyKey: string;
  body: unknown;
}

interface StyledErpResponse {
  status: number;
  response: Record<string, unknown>;
}

interface StoredErpIdempotency extends StyledErpResponse {
  fingerprint: string;
  recordedAt: string;
}

/** Local map only. A durable, tenant-scoped store is still missing. */
const store = new Map<string, StoredErpIdempotency>();

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return Object.fromEntries(entries.map(([key, item]) => [key, canonicalize(item)]));
  }
  return value;
}

export function erpFingerprint(input: Omit<ErpIdempotencyInput, "idempotencyKey">): string {
  const canonical = canonicalize({
    contractVersion: ERP_CONTRACT_VERSION,
    tenantId: input.tenantId,
    operation: input.operation,
    connector: input.connector,
    body: input.body,
  });
  return createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function storageKey(input: ErpIdempotencyInput): string {
  return `${input.tenantId}:${input.idempotencyKey}`;
}

export function checkErpIdempotency(
  input: ErpIdempotencyInput,
): { fingerprint: string; replay: boolean; stored: StoredErpIdempotency | null } {
  const fingerprint = erpFingerprint(input);
  const stored = store.get(storageKey(input)) ?? null;
  if (stored && stored.fingerprint !== fingerprint) {
    throw new ErpIdempotencyConflictError(input.connector);
  }
  return { fingerprint, replay: stored !== null, stored };
}

export function rememberErpResponse(
  input: ErpIdempotencyInput,
  fingerprint: string,
  result: StyledErpResponse,
): void {
  store.set(storageKey(input), {
    fingerprint,
    status: result.status,
    response: result.response,
    recordedAt: new Date().toISOString(),
  });
}

/** Test-only reset for the process-local map. */
export function resetErpIdempotencyStore(): void {
  store.clear();
}
