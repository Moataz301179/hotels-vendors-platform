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

/** Convert-to-RFQ payload the caller posts to the existing permission-gated route. */
export function convertToRfqs(lines: CartLine[]): { productId: string; quantity: number }[] {
  return lines
    .filter((l) => l.productId && Number.isInteger(l.quantity) && l.quantity > 0)
    .map((l) => ({ productId: l.productId, quantity: l.quantity }));
}
