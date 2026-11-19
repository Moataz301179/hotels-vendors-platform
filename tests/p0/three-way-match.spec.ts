import { describe, expect, it } from "vitest";
import { runThreeWayMatch, type OrderMatchGroup, type ToleranceRulesByTenant } from "@/lib/accounting/matching";

const tenantId = "tenant-1";

function makeGroup(overrides: Partial<OrderMatchGroup> = {}): OrderMatchGroup {
  return {
    orderId: "order-1",
    poLines: [
      { id: "po-1", orderId: "order-1", productId: "prod-food", productCategory: "Food", quantity: 100, unitPrice: 10, deliveryDate: "2026-11-19" },
    ],
    grnLines: [
      { id: "grn-1", grnId: "grn-1", orderItemId: "po-1", productId: "prod-food", orderedQuantity: 100, receivedQuantity: 100, acceptedQuantity: 100, rejectedQuantity: 0 },
    ],
    invoiceLines: [
      { id: "inv-1", invoiceId: "inv-1", orderId: "order-1", productId: "prod-food", quantity: 100, unitPrice: 10, expiryDate: "2027-01-19" },
    ],
    ...overrides,
  };
}

const tolerances: ToleranceRulesByTenant = {
  [tenantId]: {
    Food: { category: "Food", weightTolBps: 200, countTolBps: 200, priceTolBps: 0, minExpiryDays: 30 },
  },
};

describe("3-way match engine", () => {
  it("passes when PO, GRN and Invoice agree within tolerance", () => {
    const result = runThreeWayMatch({ tenantId, groups: [makeGroup()], toleranceRules: tolerances });
    expect(result.passed).toBe(true);
    expect(result.blockedOrders).toEqual([]);
    expect(result.mismatches).toEqual([]);
  });

  it("allows a 2% weight variance for Food", () => {
    const group = makeGroup();
    group.grnLines[0].acceptedQuantity = 98; // 2% short
    const result = runThreeWayMatch({ tenantId, groups: [group], toleranceRules: tolerances });
    expect(result.passed).toBe(true);
  });

  it("BLOCKS when quantity variance exceeds tolerance", () => {
    const group = makeGroup();
    group.grnLines[0].acceptedQuantity = 60; // 40% short — outside 2%
    const result = runThreeWayMatch({ tenantId, groups: [group], toleranceRules: tolerances });
    expect(result.passed).toBe(false);
    expect(result.blockedOrders).toContain("order-1");
    expect(result.mismatches.some((m) => m.field === "QUANTITY")).toBe(true);
  });

  it("BLOCKS on any price difference when price tolerance is 0", () => {
    const group = makeGroup();
    group.invoiceLines[0].unitPrice = 11; // 10% over
    const result = runThreeWayMatch({ tenantId, groups: [group], toleranceRules: tolerances });
    expect(result.passed).toBe(false);
    expect(result.mismatches.some((m) => m.field === "PRICE")).toBe(true);
  });

  it("BLOCKS when invoice expiry is inside the minimum window", () => {
    const group = makeGroup();
    group.invoiceLines[0].expiryDate = "2026-11-25"; // only 6 days after delivery, min 30
    const result = runThreeWayMatch({ tenantId, groups: [group], toleranceRules: tolerances });
    expect(result.passed).toBe(false);
    expect(result.mismatches.some((m) => m.field === "EXPIRY")).toBe(true);
  });

  it("uses count tolerance = 0 for count-based categories", () => {
    const countTolerances: ToleranceRulesByTenant = {
      [tenantId]: {
        Housekeeping: { category: "Housekeeping", weightTolBps: 0, countTolBps: 0, priceTolBps: 0, minExpiryDays: 0 },
      },
    };
    const group = makeGroup({
      poLines: [{ id: "po-1", orderId: "order-1", productId: "prod-hk", productCategory: "Housekeeping", quantity: 10, unitPrice: 5, deliveryDate: "2026-11-19" }],
      grnLines: [{ id: "grn-1", grnId: "grn-1", orderItemId: "po-1", productId: "prod-hk", orderedQuantity: 10, receivedQuantity: 9, acceptedQuantity: 9, rejectedQuantity: 1 }],
      invoiceLines: [{ id: "inv-1", invoiceId: "inv-1", orderId: "order-1", productId: "prod-hk", quantity: 9, unitPrice: 5, expiryDate: null }],
    });
    const result = runThreeWayMatch({ tenantId, groups: [group], toleranceRules: countTolerances });
    // 10 vs 9 = 10% diff with 0 tolerance → blocked
    expect(result.passed).toBe(false);
  });

  it("blocks only the failing order in a batch", () => {
    const good = makeGroup({ orderId: "order-good" });
    const bad = makeGroup({ orderId: "order-bad" });
    bad.grnLines[0].acceptedQuantity = 50;
    const result = runThreeWayMatch({ tenantId, groups: [good, bad], toleranceRules: tolerances });
    expect(result.blockedOrders).toEqual(["order-bad"]);
    expect(result.passed).toBe(false);
  });
});