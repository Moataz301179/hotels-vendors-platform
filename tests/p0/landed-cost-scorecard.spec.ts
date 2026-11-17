import { describe, expect, it } from "vitest";
import { computeLandedCost, zoneForCity, ZONE_RATES } from "@/lib/procurement/landed-cost";
import { buildSupplierScorecard } from "@/lib/intelligence/supplier-scorecard";

describe("landed cost engine", () => {
  it("prices a Cairo delivery", () => {
    const result = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Cairo" });
    // goods 1000 + VAT 140 + delivery 250 + breakage 10 = 1400
    expect(result.landedTotal).toBe(1400);
    expect(result.landedPerUnit).toBe(140);
    expect(result.breakdown.delivery).toBe(250);
  });

  it("shows how a cheap quote becomes expensive in Sharm", () => {
    const cairo = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Cairo" });
    const sharm = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Sharm" });
    expect(sharm.landedTotal).toBeGreaterThan(cairo.landedTotal);
    expect(sharm.flags.join(" ")).toMatch(/above the quoted goods value/);
  });

  it("adds a capped COD fee only for COD quotes", () => {
    const transfer = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Cairo", paymentMethod: "TRANSFER" });
    const cod = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Cairo", paymentMethod: "COD" });
    expect(cod.breakdown.codFee).toBe(15);
    expect(transfer.breakdown.codFee).toBe(0);
    const huge = computeLandedCost({ unitPrice: 100_000, quantity: 1, destination: "Cairo", paymentMethod: "COD" });
    expect(huge.breakdown.codFee).toBe(750);
  });

  it("handles per-kg delivery and VAT-inclusive quotes", () => {
    const result = computeLandedCost({ unitPrice: 100, quantity: 10, destination: "Hurghada", totalWeightKg: 50, priceIncludesVat: true });
    expect(result.breakdown.delivery).toBe(ZONE_RATES.Hurghada.deliveryFixed + ZONE_RATES.Hurghada.deliveryPerKg * 50);
    expect(result.breakdown.vat).toBe(0);
  });

  it("flags quotes far from the last-three average", () => {
    const result = computeLandedCost({ unitPrice: 130, quantity: 1, destination: "Cairo", lastThreeAverageUnitPrice: 100 });
    expect(result.flags.join(" ")).toMatch(/30% above your last three/);
  });

  it("maps destination cities to zones with honest fallbacks", () => {
    expect(zoneForCity("El Gouna")).toBe("Hurghada");
    expect(zoneForCity("Marsa Alam")).toBe("Hurghada");
    expect(zoneForCity("Dahab")).toBe("Sharm");
    expect(zoneForCity("Marassi")).toBe("NorthCoast");
    expect(zoneForCity("Nowhereville")).toBe("Cairo");
  });

  it("refuses invalid quantities", () => {
    expect(() => computeLandedCost({ unitPrice: 10, quantity: 0, destination: "Cairo" })).toThrow("INVALID_QUANTITY");
  });
});

describe("supplier scorecard", () => {
  it("grades a reliable supplier A", () => {
    const card = buildSupplierScorecard({ deliveredOrders: 10, onTimeOrders: 10, disputedOrders: 0, invoicesIssued: 10, etaRejectedInvoices: 0 });
    expect(card.score).toBe(100);
    expect(card.grade).toBe("A");
  });

  it("surfaces lateness and disputes as signals", () => {
    const card = buildSupplierScorecard({ deliveredOrders: 10, onTimeOrders: 6, disputedOrders: 2, invoicesIssued: 5, etaRejectedInvoices: 1 });
    expect(card.grade).not.toBe("A");
    expect(card.signals.join(" ")).toMatch(/arrived late/);
    expect(card.signals.join(" ")).toMatch(/reached dispute/);
  });

  it("is provisional with too few orders and never public", () => {
    const card = buildSupplierScorecard({ deliveredOrders: 1, onTimeOrders: 1, disputedOrders: 0, invoicesIssued: 0, etaRejectedInvoices: 0 });
    expect(card.signals.join(" ")).toMatch(/provisional/);
    expect(card.basis).toMatch(/never published as a public rating/);
  });
});
