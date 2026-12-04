import { createHash } from "node:crypto";

export const GRN_REQUEST_FINGERPRINT_VERSION = "grn:v1";
export const GRN_IDEMPOTENCY_CONFLICT_ERROR = "RECEIPT_IDEMPOTENCY_CONFLICT";
export const GRN_IDEMPOTENCY_FINGERPRINT_UNKNOWN_ERROR = "RECEIPT_IDEMPOTENCY_FINGERPRINT_UNKNOWN";

export const grnReplayInclude = {
  lineItems: true,
  order: { select: { status: true } },
} as const;

export type GrnReplayRecord = {
  id: string;
  requestFingerprint: string | null;
  orderId?: string;
  supplierId?: string | null;
  order: { status: string };
  lineItems?: unknown[];
  [key: string]: unknown;
};

export type GrnFingerprintInput = {
  orderId: string;
  shipmentId?: string | null;
  lines: Array<{
    orderItemId: string;
    productId: string;
    orderedQuantity: number;
    receivedQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity?: number;
    rejectionReason?: string | null;
    batchNumber?: string | null;
    expiryDate?: string | Date | null;
    conditionNotes?: string | null;
  }>;
  evidenceUrls: string[];
  evidenceFileIds: string[];
};

export type ReceiptFingerprintOrderLine = { id: string; productId: string; quantity: number };
export type ReceiptFingerprintRawLine = {
  orderItemId: string;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectionReason?: string | null;
  batchNumber?: string | null;
  expiryDate?: string | Date | null;
  conditionNotes?: string | null;
};

/*
 * Fingerprint derivation mirrors the values that the original receipt path
 * accepts and persists. It NEVER mutates a request or a stored row:
 *
 * - orderId, orderItemId and productId are used exactly as supplied (no trim);
 * - batchNumber/conditionNotes and shipmentId persist as `value || null`, so a
 *   falsy value means null while a non-empty string keeps its exact bytes;
 * - rejectionReason is trimmed by validateReceipt before persistence, so the
 *   fingerprint uses that accepted (trimmed) form;
 * - expiryDate persists as `value ? new Date(value) : null`, so blank means
 *   null and a supplied date is derived as its ISO timestamp. Create-time
 *   strings and replay-time Prisma Date objects therefore hash identically.
 *
 * Unknown extra properties on request lines are ignored (never rejected).
 */
function fingerprintOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function fingerprintRejectionReason(value: unknown): string | null {
  return typeof value === "string" ? value.trim() || null : null;
}

function fingerprintExpiryDate(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isFinite(date.getTime()) ? date.toISOString() : String(value);
}

/**
 * Kept as a public helper for callers that need "falsy optional string => null"
 * in fingerprint-land. It deliberately does NOT trim: non-empty strings keep
 * the exact value that was accepted and persisted.
 */
export function canonicalGrnString(value: unknown): string | null {
  return fingerprintOptionalString(value);
}

export type GrnCanonicalFingerprintLine = {
  orderItemId: string;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  rejectionReason: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  conditionNotes: string | null;
};

const RECEIPT_LINE_COUNT_ERROR = "Receipt must include each purchase order line exactly once.";
const RECEIPT_LINE_IDENTITY_ERROR = "Receipt contains an unknown or duplicate purchase order line.";
const RECEIPT_QUANTITY_ERROR = "Received and accepted quantities must be valid whole numbers, and accepted cannot exceed received.";
const RECEIPT_REASON_ERROR = "A rejection reason is required for rejected units.";
const RECEIPT_EXPIRY_ERROR = "Expiry dates must be valid dates.";
const RECEIPT_LINE_SHAPE_ERROR = "Receipt lines contain malformed or unknown fields.";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function canonicalOptionalLineString(line: Record<string, unknown>, key: string): string | null | typeof INVALID {
  const value = line[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return INVALID;
  return canonicalGrnString(value);
}
const INVALID = Symbol("invalid-grn-optional-string");

/**
 * Optional helper that maps raw lines to a canonical fingerprint shape. It is
 * not an acceptance gate: unknown object properties are ignored, identifiers
 * are not trimmed, and only blank optional strings map to null in this shape.
 * Acceptance stays in validateReceipt (lib/logistics/grn-acceptance.ts).
 */
export function normalizeGrnFingerprintLines(
  input: unknown,
): { ok: true; lines: GrnCanonicalFingerprintLine[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: RECEIPT_LINE_COUNT_ERROR };
  const seen = new Set<string>();
  const lines: GrnCanonicalFingerprintLine[] = [];
  for (const raw of input) {
    const line = asRecord(raw);
    if (!line) return { ok: false, error: RECEIPT_LINE_SHAPE_ERROR };
    const orderItemId = line.orderItemId;
    if (typeof orderItemId !== "string" || orderItemId.length === 0 || seen.has(orderItemId)) {
      return { ok: false, error: RECEIPT_LINE_IDENTITY_ERROR };
    }
    seen.add(orderItemId);

    const received = line.receivedQuantity;
    const accepted = line.acceptedQuantity;
    if (
      typeof received !== "number" || !Number.isSafeInteger(received) || received < 0 ||
      typeof accepted !== "number" || !Number.isSafeInteger(accepted) || accepted < 0 || accepted > received
    ) {
      return { ok: false, error: RECEIPT_QUANTITY_ERROR };
    }

    const rejectionReason = canonicalOptionalLineString(line, "rejectionReason");
    const batchNumber = canonicalOptionalLineString(line, "batchNumber");
    const expiryDate = canonicalOptionalLineString(line, "expiryDate");
    const conditionNotes = canonicalOptionalLineString(line, "conditionNotes");
    if (
      rejectionReason === INVALID || batchNumber === INVALID ||
      expiryDate === INVALID || conditionNotes === INVALID
    ) {
      return { ok: false, error: RECEIPT_LINE_SHAPE_ERROR };
    }
    if (expiryDate !== null && !Number.isFinite(Date.parse(expiryDate))) {
      return { ok: false, error: RECEIPT_EXPIRY_ERROR };
    }
    const rejectedQuantity = received - accepted;
    if (rejectedQuantity > 0 && rejectionReason === null) return { ok: false, error: RECEIPT_REASON_ERROR };

    lines.push({
      orderItemId,
      receivedQuantity: received,
      acceptedQuantity: accepted,
      rejectedQuantity,
      rejectionReason,
      batchNumber,
      expiryDate,
      conditionNotes,
    });
  }
  return { ok: true, lines };
}

/**
 * Attach immutable line identity (productId/orderedQuantity) to the raw
 * request lines. Identity comes from live OrderItem rows on create and from
 * the stored receipt snapshot on replay. Identifiers are used verbatim and
 * unknown properties are ignored; rejectedQuantity is always recomputed.
 */
export function normalizeReceiptLinesForFingerprint(
  items: ReceiptFingerprintOrderLine[],
  input: unknown,
): { ok: true; lines: GrnFingerprintInput["lines"] } | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: RECEIPT_LINE_COUNT_ERROR };
  if (input.length !== items.length) return { ok: false, error: RECEIPT_LINE_COUNT_ERROR };
  const itemById = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const lines: GrnFingerprintInput["lines"] = [];
  for (const raw of input) {
    const line = asRecord(raw);
    if (!line) return { ok: false, error: RECEIPT_LINE_SHAPE_ERROR };
    const orderItemId = line.orderItemId;
    if (typeof orderItemId !== "string" || seen.has(orderItemId)) {
      return { ok: false, error: RECEIPT_LINE_IDENTITY_ERROR };
    }
    seen.add(orderItemId);
    const item = itemById.get(orderItemId);
    if (!item) return { ok: false, error: RECEIPT_LINE_IDENTITY_ERROR };

    const received = line.receivedQuantity;
    const accepted = line.acceptedQuantity;
    if (
      typeof received !== "number" || !Number.isSafeInteger(received) || received < 0 ||
      typeof accepted !== "number" || !Number.isSafeInteger(accepted) || accepted < 0 || accepted > received
    ) {
      return { ok: false, error: RECEIPT_QUANTITY_ERROR };
    }

    lines.push({
      orderItemId,
      productId: item.productId,
      orderedQuantity: item.quantity,
      receivedQuantity: received,
      acceptedQuantity: accepted,
      rejectedQuantity: received - accepted,
      rejectionReason: line.rejectionReason as string | null | undefined,
      batchNumber: line.batchNumber as string | null | undefined,
      expiryDate: line.expiryDate as string | Date | null | undefined,
      conditionNotes: line.conditionNotes as string | null | undefined,
    });
  }
  return { ok: true, lines };
}

/**
 * Canonical request identity for GRN idempotency.
 *
 * Derivation rules (identical on create and replay):
 * - Versioned prefix (`grn:v1`) so future format changes are explicit.
 * - Object property order is explicit in the serialized payload.
 * - Identifiers and stored metadata strings keep their exact supplied value;
 *   only the persisted `|| null` blank mapping is applied.
 * - rejectionReason uses validateReceipt's accepted (trimmed) form.
 * - expiryDate uses the persisted Date's ISO form (blank => null).
 * - Lines are canonicalized by orderItemId ascending (localeCompare sort).
 * - Evidence URLs and file IDs are deduped and sorted lexicographically.
 * - The fingerprint never depends on remaining quantities, order status or
 *   generated IDs.
 */
export function buildGrnRequestFingerprint(input: GrnFingerprintInput) {
  const canonical = {
    version: GRN_REQUEST_FINGERPRINT_VERSION,
    orderId: input.orderId,
    shipmentId: fingerprintOptionalString(input.shipmentId),
    lines: [...input.lines]
      .map((line) => ({
        orderItemId: line.orderItemId,
        productId: line.productId,
        orderedQuantity: line.orderedQuantity,
        receivedQuantity: line.receivedQuantity,
        acceptedQuantity: line.acceptedQuantity,
        rejectedQuantity: line.receivedQuantity - line.acceptedQuantity,
        rejectionReason: fingerprintRejectionReason(line.rejectionReason),
        batchNumber: fingerprintOptionalString(line.batchNumber),
        expiryDate: fingerprintExpiryDate(line.expiryDate),
        conditionNotes: fingerprintOptionalString(line.conditionNotes),
      }))
      .sort((a, b) => a.orderItemId.localeCompare(b.orderItemId)),
    evidenceUrls: [...new Set(input.evidenceUrls)].sort(),
    evidenceFileIds: [...new Set(input.evidenceFileIds)].sort(),
  };
  return `${GRN_REQUEST_FINGERPRINT_VERSION}:${createHash("sha256").update(JSON.stringify(canonical)).digest("hex")}`;
}

export type GrnCanonicalFingerprintRequest = {
  orderId: string;
  shipmentId?: string | null;
  lines: unknown[];
  evidenceUrls: string[];
  evidenceFileIds: string[];
};

/** The one entry point used by create, replay and P2002 recovery. */
export function buildGrnFingerprintForCanonicalRequest(
  request: GrnCanonicalFingerprintRequest,
  identityLines: ReceiptFingerprintOrderLine[],
): { ok: true; fingerprint: string; lines: GrnFingerprintInput["lines"] } | { ok: false; error: string } {
  const orderId = request.orderId;
  if (typeof orderId !== "string" || orderId.length === 0) return { ok: false, error: "Order ID is required." };
  const withIdentity = normalizeReceiptLinesForFingerprint(identityLines, request.lines);
  if (!withIdentity.ok) return withIdentity;
  const fingerprint = buildGrnRequestFingerprint({
    orderId,
    shipmentId: request.shipmentId,
    lines: withIdentity.lines,
    evidenceUrls: request.evidenceUrls,
    evidenceFileIds: request.evidenceFileIds,
  });
  return { ok: true, fingerprint, lines: withIdentity.lines };
}

/**
 * Identity stored on the receipt at creation time. Replay uses THIS snapshot,
 * never the live OrderItem rows, so later order edits cannot turn an exact
 * retry into a conflict. Identifiers are read verbatim (no trimming).
 */
export function storedGrnIdentityLines(existing: GrnReplayRecord): ReceiptFingerprintOrderLine[] | null {
  if (!Array.isArray(existing.lineItems) || existing.lineItems.length === 0) return null;
  const identity: ReceiptFingerprintOrderLine[] = [];
  const seen = new Set<string>();
  for (const raw of existing.lineItems) {
    const line = asRecord(raw);
    if (!line) return null;
    const id = line.orderItemId;
    const productId = line.productId;
    const quantity = line.orderedQuantity;
    if (
      typeof id !== "string" || id.length === 0 ||
      typeof productId !== "string" || productId.length === 0 || seen.has(id) ||
      typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0
    ) return null;
    seen.add(id);
    identity.push({ id, productId, quantity });
  }
  return identity;
}

export type GrnReplayEvaluation =
  | { type: "replay"; grn: GrnReplayRecord; orderStatus: string }
  | { type: "conflict"; status: 409; error: typeof GRN_IDEMPOTENCY_CONFLICT_ERROR | typeof GRN_IDEMPOTENCY_FINGERPRINT_UNKNOWN_ERROR };

export function evaluateGrnIdempotencyReplay(existing: GrnReplayRecord, requestFingerprint: string): GrnReplayEvaluation {
  if (!existing.requestFingerprint) {
    // Old rows cannot prove equivalence safely from persisted mutable/partial
    // fields, so same-key replays fail closed.
    return { type: "conflict", status: 409, error: GRN_IDEMPOTENCY_FINGERPRINT_UNKNOWN_ERROR };
  }
  if (existing.requestFingerprint !== requestFingerprint) {
    return { type: "conflict", status: 409, error: GRN_IDEMPOTENCY_CONFLICT_ERROR };
  }
  return { type: "replay", grn: existing, orderStatus: existing.order.status };
}

/**
 * ENFORCEMENT of replay independence from live order lines (item 3): the
 * fingerprint is rebuilt from the receipt's persisted line snapshot. The route
 * calls this before any order-status / remaining-quantity check, so a final
 * receipt replays even if OrderItem.quantity or .receivedQuantity was changed
 * afterwards. If the snapshot is missing or malformed it fails closed.
 */
export function evaluateGrnStoredReplay(
  existing: GrnReplayRecord,
  request: GrnCanonicalFingerprintRequest,
): GrnReplayEvaluation {
  const identity = storedGrnIdentityLines(existing);
  if (!identity) {
    return { type: "conflict", status: 409, error: GRN_IDEMPOTENCY_FINGERPRINT_UNKNOWN_ERROR };
  }
  const built = buildGrnFingerprintForCanonicalRequest(request, identity);
  if (!built.ok) {
    // Explicit fail-closed policy (FINGERPRINT_UNKNOWN, not CONFLICT): an
    // unknown/duplicate requested line identity (or otherwise unattachable
    // request) cannot be compared with the stored snapshot, so equivalence is
    // unknown. Callers return only this error code — never the stored receipt
    // body, its line snapshot, or any fingerprint material.
    return { type: "conflict", status: 409, error: GRN_IDEMPOTENCY_FINGERPRINT_UNKNOWN_ERROR };
  }
  return evaluateGrnIdempotencyReplay(existing, built.fingerprint);
}

export function publicGrnReplay<T extends { supplierId?: string | null; order?: unknown; requestFingerprint?: string | null }>(grn: T) {
  const copy = { ...grn } as Record<string, unknown>;
  delete copy.supplierId;
  delete copy.order;
  delete copy.requestFingerprint;
  return copy;
}

// Prisma reports the exact column set for a PostgreSQL P2002 in meta.target.
// Only the GoodsReceiptNote(tenantId, idempotencyKey) constraint may enter the
// idempotency-replay branch. The explicit string forms cover Prisma versions
// that report the constraint name instead of the column array; unrelated
// constraints (including supersets) never match.
const GRN_IDEMPOTENCY_CONSTRAINT_FIELDS = ["idempotencyKey", "tenantId"];
const GRN_IDEMPOTENCY_CONSTRAINT_NAMES = new Set([
  "GoodsReceiptNote_tenantId_idempotencyKey_key",
  "tenantId_idempotencyKey",
]);

function uniqueTargetHasExactFields(target: unknown) {
  if (Array.isArray(target)) {
    if (target.length !== GRN_IDEMPOTENCY_CONSTRAINT_FIELDS.length) return false;
    if (!target.every((field) => typeof field === "string")) return false;
    const fields = [...target].sort();
    return fields.every((field, index) => field === GRN_IDEMPOTENCY_CONSTRAINT_FIELDS[index]);
  }
  if (typeof target === "string") return GRN_IDEMPOTENCY_CONSTRAINT_NAMES.has(target);
  return false;
}

export function isGrnIdempotencyUniqueViolation(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; meta?: { target?: unknown } };
  return record.code === "P2002" && uniqueTargetHasExactFields(record.meta?.target);
}
