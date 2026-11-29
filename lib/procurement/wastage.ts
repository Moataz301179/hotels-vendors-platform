/**
 * Local wastage capture.
 *
 * Wastage is a physical fact observed by the hotel, not a price, offer or
 * forecast. Events are validated and appended immutably so a caller can keep
 * them in local memory until an authorized persistence path exists. No
 * database, network or order mutation happens here.
 */

export const WASTAGE_REASONS = [
  "SPOILAGE",
  "DAMAGE",
  "OVER_PREPARATION",
  "EXPIRY",
  "THEFT",
  "OTHER",
] as const;

export type WastageReason = (typeof WASTAGE_REASONS)[number];

export type WastageEvent = {
  id: string;
  tenantId: string;
  productId: string;
  /** Quantity in the product's own unit of measure; must be positive and finite. */
  quantity: number;
  reason: WastageReason;
  occurredAt: Date;
  note?: string;
};

export type WastageEventInput = Omit<WastageEvent, "id"> & { id?: string };

export type WastageSummaryRow = {
  productId: string;
  reason: WastageReason;
  totalQuantity: number;
  eventCount: number;
  lastOccurredAt: Date | null;
};

export type ProductWastage = {
  productId: string;
  totalQuantity: number;
  eventCount: number;
  reasons: readonly WastageReason[];
  lastOccurredAt: Date | null;
};

function isNonEmpty(value: string): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function isUsableDate(value: Date): boolean {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function isReason(value: unknown): value is WastageReason {
  return typeof value === "string" && (WASTAGE_REASONS as readonly string[]).includes(value);
}

/** Validate one observation. Throws instead of coercing an unclear fact. */
export function validateWastageEvent(input: WastageEventInput): WastageEvent {
  if (!isNonEmpty(input.tenantId)) throw new Error("Wastage event requires a tenantId.");
  if (!isNonEmpty(input.productId)) throw new Error("Wastage event requires a productId.");
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new Error("Wastage quantity must be a positive, finite number.");
  }
  if (!isReason(input.reason)) throw new Error("Wastage reason is not recognized.");
  if (!isUsableDate(input.occurredAt)) throw new Error("Wastage event requires a valid occurredAt date.");
  if (input.id !== undefined && !isNonEmpty(input.id)) throw new Error("Wastage id cannot be blank.");
  return { ...input, id: input.id ?? "" };
}

/** Append a validated event without mutating the supplied history. */
export function recordWastageEvent(
  events: readonly WastageEvent[],
  input: WastageEventInput,
): WastageEvent[] {
  const validated = validateWastageEvent(input);
  let id = validated.id;
  if (!id) {
    let candidate = `wastage-${events.length + 1}`;
    while (events.some((event) => event.id === candidate)) {
      candidate = `wastage-${Number(candidate.slice("wastage-".length)) + 1}`;
    }
    id = candidate;
  } else if (events.some((event) => event.id === id)) {
    throw new Error(`Wastage id ${id} already exists.`);
  }
  return [...events, { ...validated, id }];
}

/** Summary by product and reason. Empty history produces an empty summary. */
export function summarizeWastage(events: readonly WastageEvent[]): WastageSummaryRow[] {
  const groups = new Map<string, WastageSummaryRow>();
  for (const event of events) {
    if (!isNonEmpty(event.productId) || !isReason(event.reason)) continue;
    if (!Number.isFinite(event.quantity) || event.quantity <= 0) continue;
    if (!isUsableDate(event.occurredAt)) continue;
    const key = `${event.productId}\u0000${event.reason}`;
    const row = groups.get(key) ?? {
      productId: event.productId,
      reason: event.reason,
      totalQuantity: 0,
      eventCount: 0,
      lastOccurredAt: null,
    };
    row.totalQuantity += event.quantity;
    row.eventCount += 1;
    if (!row.lastOccurredAt || event.occurredAt > row.lastOccurredAt) {
      row.lastOccurredAt = event.occurredAt;
    }
    groups.set(key, row);
  }
  return [...groups.values()].sort(
    (a, b) => a.productId.localeCompare(b.productId) || a.reason.localeCompare(b.reason),
  );
}

/** Product-level roll-up used by the forecast and draft explanations. */
export function wastageByProduct(events: readonly WastageEvent[]): ProductWastage[] {
  const byProduct = new Map<string, ProductWastage>();
  for (const row of summarizeWastage(events)) {
    const product = byProduct.get(row.productId) ?? {
      productId: row.productId,
      totalQuantity: 0,
      eventCount: 0,
      reasons: [],
      lastOccurredAt: null,
    };
    product.totalQuantity += row.totalQuantity;
    product.eventCount += row.eventCount;
    product.reasons = [...product.reasons, row.reason];
    if (row.lastOccurredAt && (!product.lastOccurredAt || row.lastOccurredAt > product.lastOccurredAt)) {
      product.lastOccurredAt = row.lastOccurredAt;
    }
    byProduct.set(row.productId, product);
  }
  return [...byProduct.values()].sort((a, b) => a.productId.localeCompare(b.productId));
}
