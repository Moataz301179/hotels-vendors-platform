/**
 * Device-local draft cart model.
 *
 * This is NOT a server cart. No Cart model, no `/api/v2/cart` route: the schema
 * model exists unmounted and server persistence requires a new authorised route.
 * This model only shapes the offline-safe list the phone stores under the owner
 * draft key `cart:draft` inside `hovin_draft` (same SQLite storage the GRN
 * receipt draft already uses).
 */
export type CartLine = {
  productId: string;
  name: string;
  quantity: number;
  unit: string;
  stagedAt: number;
};

export function addLine(lines: CartLine[], line: Omit<CartLine, "stagedAt"> & { stagedAt?: number }): CartLine[] {
  const stagedAt = line.stagedAt ?? Date.now();
  const existing = lines.find((l) => l.productId === line.productId);
  if (existing) {
    return lines.map((l) =>
      l.productId === line.productId ? { ...l, quantity: l.quantity + line.quantity, stagedAt } : l,
    );
  }
  return [...lines, { ...line, stagedAt }];
}

export function removeLine(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((l) => l.productId !== productId);
}

export function setLineQuantity(lines: CartLine[], productId: string, quantity: number): CartLine[] {
  if (!Number.isInteger(quantity) || quantity < 1) return removeLine(lines, productId);
  return lines.map((l) => (l.productId === productId ? { ...l, quantity } : l));
}

export function clearLines(): CartLine[] {
  return [];
}

/**
 * Stable `x-idempotency-key` for one RFQ intent, accepted by `POST /api/v2/rfq`
 * (`^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$`). Reusing the same key after a lost
 * response returns the existing RFQ (`idempotent: true`) instead of creating a
 * duplicate. `attempt` must be stable across retries and change when the buyer
 * intentionally starts a new request (e.g. `line.stagedAt` or a per-attempt token).
 */
export function rfqIdempotencyKey(productId: string, quantity: number, attempt: string | number): string {
  const safe = (value: string) => value.replace(/[^A-Za-z0-9._:-]/g, "_");
  const prefix = "hovin-rfq:";
  const tail = `:${quantity}:${safe(String(attempt)).slice(-40)}`;
  const id = safe(productId).slice(0, Math.max(1, 191 - prefix.length - tail.length));
  return `${prefix}${id}${tail}`;
}

/** Convert-to-RFQ payload the caller posts to the existing permission-gated route. */
export function convertToRfqs(lines: CartLine[]): { productId: string; quantity: number }[] {
  return lines
    .filter((l) => l.productId && Number.isInteger(l.quantity) && l.quantity > 0)
    .map((l) => ({ productId: l.productId, quantity: l.quantity }));
}
