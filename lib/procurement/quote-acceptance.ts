/**
 * Pure guards and response shaping for controlled quote acceptance.
 *
 * The route performs the transaction; these helpers keep the commercial rules
 * testable without a database and make retry reconciliation deterministic.
 * Mobile acceptance remains disabled; this is the server-side safeguard layer.
 */

export const ACCEPT_QUOTE_IDEMPOTENCY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$/;
export const MAX_ACCEPTABLE_TOTAL = 9_000_000_000;
export const EXCEPTION_REASON_MIN = 10;
export const EXCEPTION_REASON_MAX = 500;

/** Existing persisted link between an accepted quote and its order. */
export function acceptanceOrderMarker(quoteId: string): string {
  return `Supplier quote ${quoteId}`;
}

export type AcceptanceCosts = {
  productCost: number | null;
  deliveryCost: number | null;
  taxCost: number | null;
  totalCost: number | null;
};

/** A quote may only become an order when product, delivery, tax and total are all known. */
export function acceptanceCostsUsable(quantity: number, unitPrice: unknown, costs: AcceptanceCosts): boolean {
  const finiteUnitPrice = Number(unitPrice);
  if (!Number.isInteger(quantity) || quantity <= 0) return false;
  if (!Number.isFinite(finiteUnitPrice) || finiteUnitPrice <= 0) return false;
  return (
    costs.productCost !== null &&
    costs.deliveryCost !== null &&
    costs.taxCost !== null &&
    costs.totalCost !== null &&
    Number.isFinite(costs.totalCost) &&
    costs.totalCost > 0 &&
    costs.totalCost <= MAX_ACCEPTABLE_TOTAL
  );
}

/** The sealed response window is open while the deadline is still in the future. */
export function sealedWindowOpen(deadline: Date | string | null | undefined, now: Date = new Date()): boolean {
  if (!deadline) return false;
  const value = deadline instanceof Date ? deadline : new Date(deadline);
  if (Number.isNaN(value.getTime())) return false;
  return value.getTime() > now.getTime();
}

/** Early selection is only an explicit exception on a single-supplier request. */
export function earlySelectionAllowed(assignedSuppliers: number, exceptionReason?: string | null): boolean {
  return Boolean(exceptionReason && exceptionReason.trim().length >= EXCEPTION_REASON_MIN) && assignedSuppliers === 1;
}

export function exceptionReasonValid(reason?: string | null): boolean {
  if (reason === undefined || reason === null) return false;
  const trimmed = reason.trim();
  return trimmed.length >= EXCEPTION_REASON_MIN && trimmed.length <= EXCEPTION_REASON_MAX;
}

export function idempotencyKeyValid(key?: string | null): boolean {
  if (!key) return false;
  return ACCEPT_QUOTE_IDEMPOTENCY_PATTERN.test(key.trim());
}

export type AcceptanceOutcome = {
  idempotent: boolean;
  retryHint: string | null;
};

/** A retry of an already-converted quote is a success, not a new commitment. */
export function acceptanceOutcome(existingOrderFound: boolean): AcceptanceOutcome {
  return existingOrderFound
    ? { idempotent: true, retryHint: null }
    : { idempotent: false, retryHint: "SUPPLIER_QUOTE_ACCEPTED" };
}
