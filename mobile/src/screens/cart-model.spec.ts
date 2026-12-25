import { describe, expect, it } from "vitest";
import { addLine, clearLines, convertToRfqs, removeLine, rfqIdempotencyKey, setLineQuantity, type CartLine } from "./cart-model";

const T0 = 1700000000000;

function line(productId: string, quantity: number, stagedAt = T0): CartLine {
  return { productId, name: `Item ${productId}`, quantity, unit: "kg", stagedAt };
}

describe("device draft cart model", () => {
  it("stages a new line with product, quantity and unit", () => {
    const out = addLine([], { productId: "p1", name: "Tomatoes", quantity: 20, unit: "kg", stagedAt: T0 });
    expect(out).toEqual([{ productId: "p1", name: "Tomatoes", quantity: 20, unit: "kg", stagedAt: T0 }]);
  });

  it("merges a repeat stage of the same product instead of duplicating it", () => {
    const seeded = [line("p1", 20)];
    const out = addLine(seeded, { productId: "p1", name: "Tomatoes", quantity: 5, unit: "kg", stagedAt: T0 });
    expect(out).toHaveLength(1);
    expect(out[0].quantity).toBe(25);
  });

  it("keeps different products as separate lines", () => {
    const out = addLine([line("p1", 20)], { productId: "p2", name: "Onions", quantity: 12, unit: "kg", stagedAt: T0 });
    expect(out).toHaveLength(2);
  });

  it("removes exactly the staged product", () => {
    const seeded = [line("p1", 20), line("p2", 4)];
    expect(removeLine(seeded, "p2")).toEqual([line("p1", 20)]);
    expect(removeLine(seeded, "missing")).toEqual(seeded);
  });

  it("sets a new integer quantity; zero or invalid quantity removes the line", () => {
    const seeded = [line("p1", 20)];
    expect(setLineQuantity(seeded, "p1", 7)).toEqual([line("p1", 7)]);
    expect(setLineQuantity(seeded, "p1", 0)).toEqual([]);
    expect(setLineQuantity(seeded, "p1", -3)).toEqual([]);
    expect(setLineQuantity(seeded, "p1", 2.5)).toEqual([]);
  });

  it("converts staged lines to the POST body shape for the permission-gated RFQ route", () => {
    const seeded = [line("p1", 20), line("p2", 4)];
    expect(convertToRfqs(seeded)).toEqual([
      { productId: "p1", quantity: 20 },
      { productId: "p2", quantity: 4 },
    ]);
  });

  it("drops empty product ids and non-positive quantities from conversion", () => {
    const seeded: CartLine[] = [line("p1", 20), { ...line("", 3) }, { ...line("p3", 0) }];
    expect(convertToRfqs(seeded)).toEqual([{ productId: "p1", quantity: 20 }]);
  });

  it("clearLines returns an empty device list", () => {
    expect(clearLines()).toEqual([]);
  });

  it("derives a stable server-accepted RFQ idempotency key from the staged intent", () => {
    const key = rfqIdempotencyKey("prod-123", 20, T0);
    expect(key).toBe(rfqIdempotencyKey("prod-123", 20, T0));
    expect(key).toMatch(/^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$/);
    expect(rfqIdempotencyKey("prod-123", 21, T0)).not.toBe(key);
    expect(rfqIdempotencyKey("prod-123", 20, T0 + 1)).not.toBe(key);
  });

  it("bounds unusual ids and attempts so the key stays within 191 characters", () => {
    const key = rfqIdempotencyKey(`${"x".repeat(400)}/bad`, 999, "y".repeat(400));
    expect(key.length).toBeLessThanOrEqual(191);
    expect(key).toMatch(/^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$/);
    expect(key).not.toContain("/");
  });
});
