/**
 * Solver Layer B2 — supplier-neutral publisher matrix emitter/serializer.
 *
 * The emitted row is the exact internal column set governed by
 * `docs/handovers/hv-solver-layer.md` §0 (which overrides the conflicting B2
 * draft text at lines 119/123):
 *
 *   tenantId · supplierKey · productId · productSku · dnaCategory ·
 *   productCategory · capacity · cost · rowHash · offerSerial · etaCleared
 *
 * No supplier name/legalName/taxId, no Invoice.etaUuid or ETA tax id, no source
 * URL and no hotel identity may ever enter a row. `capacity` and `cost` are
 * internal-only and never reach a buyer-facing surface before disclosure.
 *
 * UNRESOLVED (R-B10 / R2): "cloud=R.java" has no definition anywhere in the
 * repository (only hv-solver-layer.md:178,208,282). It is logged verbatim here
 * and deliberately NOT encoded as a constant or guessed mapping. The
 * Integration Lead must supply the canonical meaning before the schema freezes.
 */

import { createHash } from "node:crypto";
import {
  buildProofFixtures,
  DNA_CATEGORIES,
  type ProofFixture,
} from "./seed-fixtures";
import { computeKeyHash, computeRowHash } from "./log-keys";

export type DnaCategory = (typeof DNA_CATEGORIES)[number];

/** Only the VERIFIED mapping is asserted; all other DNA categories are UNMAPPED. */
export type MatrixProductCategory = "F_AND_B" | "UNMAPPED";
export const UNMAPPED: MatrixProductCategory = "UNMAPPED";

/** Banned field names in solver rows (stricter than the B1 helper). */
export const SOLVER_B2_BANNED_FIELDS = [
  "supplierName",
  "supplierLegalName",
  "supplierTaxId",
  "etaUuid",
  "etaTaxId",
  "sourceUrl",
  "hotelName",
  "hotelTaxId",
  "name",
  "legalName",
  "taxId",
] as const;

export const HV_SOLVER_ANONYMITY_DRIFT = "HV_SOLVER_ANONYMITY_DRIFT";

export class SolverAnonymityError extends Error {
  readonly fields: string[];
  constructor(fields: string[]) {
    super(`${HV_SOLVER_ANONYMITY_DRIFT}: ${fields.join(",")}`);
    this.name = "SolverAnonymityError";
    this.fields = fields;
  }
}

/**
 * Fail-closed anonymity assertion. The B1 `assertSupplierNeutral` only checks
 * flat `Supplier.name`/`legalName`/`taxId` keys and misreports missing fields,
 * so every emitted B2 row is checked against the full banned set here as well.
 * Nested plain objects are checked too, so a smuggled identity cannot hide one
 * level down.
 */
export function assertSolverRowAnonymous(row: unknown): void {
  const banned = new Set<string>(SOLVER_B2_BANNED_FIELDS);
  const leaked: string[] = [];

  const visit = (value: unknown, path: string, depth: number) => {
    if (depth > 4 || value === null || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, `${path}[${i}]`, depth + 1));
      return;
    }
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (banned.has(key)) leaked.push(path ? `${path}.${key}` : key);
      visit(nested, path ? `${path}.${key}` : key, depth + 1);
    }
  };

  visit(row, "", 0);
  if (leaked.length > 0) throw new SolverAnonymityError(leaked);
}

/** Content of a matrix row before its idempotency digest is computed. */
export type MatrixRowInput = {
  tenantId: string;
  supplierKey: string;
  productId: string;
  productSku: string;
  dnaCategory: DnaCategory;
  productCategory: MatrixProductCategory;
  capacity: number | null;
  /** Credit-basis merchandise cost. This is the hotel-facing commercial value. */
  cost: string | null;
  /** Factorable flag from the dual-price engine's resolveDualPrice output. */
  factorable?: boolean | null;
  /** Resolved spread between credit and cash in basis points when both are set. */
  resolvedBufferBps?: number | null;
  etaCleared: boolean;
};

export type MatrixRow = MatrixRowInput & {
  offerSerial: string;
  rowHash: string;
};

/** Map DNA operational categories to ProductCategory ONLY where verified. */
export function mapDnaToProductCategory(category: DnaCategory): MatrixProductCategory {
  // VERIFIED: F&B -> F_AND_B (dry-run catalog import :69-81, ProductCategory enum).
  // Everything else is partial/unresolved: Housekeeping, Engineering, Stewarding,
  // Front Office (Cards & Lockers) and the OS&E half of FF&E / OS&E have no
  // explicit repo mapping. Do NOT assert FFE/CONSUMABLES/GUEST_SUPPLIES/SERVICES.
  return category === "F&B" ? "F_AND_B" : UNMAPPED;
}

/** Stable anonymous product id derived from tenant + category + SKU. */
export function deriveProductId(
  tenantId: string,
  category: DnaCategory,
  sku: string
): string {
  if (!tenantId) throw new Error("tenantId is required for solver matrix ids (G1)");
  return `PFX-${createHash("sha256")
    .update(`${tenantId}|${category}|${sku}`)
    .digest("hex")
    .slice(0, 20)}`;
}

/** Stable product key derived from productId; the offer uniqueness compound. */
export function deriveProductKey(productId: string): string {
  return createHash("sha256").update(productId).digest("hex").slice(0, 24);
}

/** Canonical Decimal(12,2) string: equivalent costs must hash identically. */
export function normalizeMatrixCost(cost: string | null): string | null {
  if (cost === null) return null;
  const value = Number(cost);
  return Number.isFinite(value) ? value.toFixed(2) : cost;
}

/**
 * Server-derived offer serial, unique per (tenantId, dnaCategory, productKey).
 * Never client-supplied and never returned to a buyer-facing surface.
 */
export function deriveOfferSerial(
  tenantId: string,
  category: DnaCategory,
  productKey: string
): string {
  return `OS-${createHash("sha256")
    .update(`${tenantId}|${category}|${productKey}`)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase()}`;
}

/** Canonical, delimiter-safe serialization used for hashing/log keys. */
export function serializeMatrixRow(
  row: MatrixRowInput & { offerSerial: string }
): string {
  return [
    row.tenantId,
    row.supplierKey,
    row.productId,
    row.productSku,
    row.dnaCategory,
    row.productCategory,
    row.capacity === null ? "" : String(row.capacity),
    normalizeMatrixCost(row.cost) ?? "",
    row.offerSerial,
    row.factorable === true ? "1" : row.factorable === false ? "0" : "",
    row.resolvedBufferBps === null || row.resolvedBufferBps === undefined ? "" : String(row.resolvedBufferBps),
    row.etaCleared ? "1" : "0",
  ].join("\u001f");
}

/** Build one anonymity-clean matrix row with server-derived hash and serial. */
export function buildMatrixRow(
  input: MatrixRowInput,
  publisherSlug: string
): MatrixRow {
  // Normalize before hashing AND storage so "25" and "25.00" are one offer.
  const normalized: MatrixRowInput = { ...input, cost: normalizeMatrixCost(input.cost) };
  assertSolverRowAnonymous(normalized);
  const productKey = deriveProductKey(normalized.productId);
  const offerSerial = deriveOfferSerial(normalized.tenantId, normalized.dnaCategory, productKey);
  const withSerial = { ...normalized, offerSerial };
  const keyInput = {
    tenantId: normalized.tenantId,
    category: normalized.dnaCategory,
    sku: normalized.productSku,
    publisherSlug,
  };
  // The row digest is the B1 log-key backstop digest, so the log key and the
  // PublisherItem row share one idempotency identity across reruns.
  const rowHash = computeRowHash(keyInput, serializeMatrixRow(withSerial));
  const row: MatrixRow = { ...withSerial, rowHash };
  assertSolverRowAnonymous(row);
  return row;
}

/** B1 log-key input for a matrix row (reused by the POST route). */
export function matrixLogKeyInput(row: MatrixRow, publisherSlug: string) {
  return {
    tenantId: row.tenantId,
    category: row.dnaCategory,
    sku: row.productSku,
    publisherSlug,
  };
}

/** Alias kept explicit so callers never re-hash with a different key recipe. */
export const computeMatrixKeyHash = computeKeyHash;

/**
 * Emit the 60 anonymous proof-fixture rows (10 × 6 DNA categories) for a
 * tenant. Fixtures are the canonical matrix source; tenantId is always the
 * caller's authenticated value, never hardcoded (G1).
 *
 * Rows are CANDIDATE matrix rows. S1 (scraped/unverified = never bindable or
 * released) is enforced at the publish path via `isFixtureBindable`.
 */
export function emitMatrixRows(tenantId: string, publisherSlug: string): MatrixRow[] {
  return buildProofFixtures(tenantId).map((fixture) =>
    buildMatrixRow(fixtureToMatrixInput(fixture), publisherSlug)
  );
}

/** Convert an anonymous proof fixture into the exact matrix column set. */
export function fixtureToMatrixInput(fixture: ProofFixture): MatrixRowInput {
  return {
    tenantId: fixture.tenantId,
    supplierKey: fixture.supplierKey,
    productId: deriveProductId(fixture.tenantId, fixture.category, fixture.sku),
    productSku: fixture.sku,
    dnaCategory: fixture.category,
    productCategory: mapDnaToProductCategory(fixture.category),
    capacity: fixture.capacity,
    cost: fixture.cost,
    etaCleared: false,
  };
}

/**
 * S1 gate: only verified, active, non-stub supplier rows may be bound or
 * released. Scraped/DRAFT/unverified fixture stubs are NEVER_BINDABLE.
 */
export function isFixtureBindable(fixture: ProofFixture): boolean {
  return (
    fixture.supplierVerified &&
    fixture.flags.includes("BINDABLE") &&
    !fixture.flags.includes("NEVER_BINDABLE") &&
    !fixture.flags.includes("UNVERIFIED_STUB")
  );
}
