import { describe, expect, it } from "vitest";
import { buildParLevelSuggestions, type DeliveryLine, type ProductMeta } from "@/lib/procurement/par-levels";

const product = (overrides: Partial<ProductMeta> = {}): ProductMeta => ({
  id: "p1", name: "Bath towel 70x140", sku: "HV-T1", category: "GUEST_SUPPLIES",
  unitOfMeasure: "piece", reorderQty: 50, images: [], ...overrides,
});
const meta = new Map([["p1", product()]]);
const at = (daysAgo: number, today: Date, quantity = 100): DeliveryLine => ({
  productId: "p1", quantity, deliveredAt: new Date(today.getTime() - daysAgo * 86_400_000),
});
const today = new Date(Date.UTC(2026, 10, 17));

describe("par-level requisition", () => {
  it("suggests a product whose delivery cycle says it is due", () => {
    const suggestions = buildParLevelSuggestions([at(30, today), at(15, today)], meta, today);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]).toMatchObject({ confidence: "MEDIUM" });
    expect(suggestions[0].cycleDays).toBe(15);
    expect(suggestions[0].daysSinceLastDelivery).toBe(15);
    // 200 units over 30 days → ~6.67/day × 15-day cycle × 1.1 ≈ 111
    expect(suggestions[0].suggestedQuantity).toBe(110);
    expect(suggestions[0].basis).toContain("2 deliveries");
  });

  it("does not suggest a product that received a delivery mid-cycle", () => {
    const suggestions = buildParLevelSuggestions([at(40, today), at(35, today), at(33, today), at(2, today)], meta, today);
    expect(suggestions).toHaveLength(0);
  });

  it("requires two deliveries before any cycle can be claimed", () => {
    expect(buildParLevelSuggestions([at(10, today)], meta, today)).toHaveLength(0);
  });

  it("marks high confidence at three or more deliveries", () => {
    const suggestions = buildParLevelSuggestions([at(45, today), at(30, today), at(15, today)], meta, today);
    expect(suggestions[0].confidence).toBe("HIGH");
  });

  it("never drops below the product's recorded reorder quantity", () => {
    const suggestions = buildParLevelSuggestions([at(30, today, 2), at(15, today, 2)], meta, today);
    expect(suggestions[0].suggestedQuantity).toBe(50);
  });

  it("ignores products with no metadata or non-positive lines", () => {
    const lines = [{ productId: "ghost", quantity: 10, deliveredAt: new Date(today.getTime() - 86_400_000) }, at(30, today, 0), at(15, today, 0)];
    expect(buildParLevelSuggestions(lines, meta, today)).toHaveLength(0);
  });
});
