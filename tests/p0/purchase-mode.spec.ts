import { describe, expect, it } from "vitest";
import { choosePurchaseMode, isPriceValidAt } from "@/lib/procurement/purchase-mode";

describe("private purchase-mode router", () => {
  it("reorders from the private catalog when a valid contracted price exists", () => {
    const decision = choosePurchaseMode({ hasValidContractedPrice: true });
    expect(decision.mode).toBe("PRIVATE_CATALOG");
    expect(decision.responseWindowHours).toBeNull();
    expect(decision.compareOn).toBe("contracted_price");
  });

  it("routes new or variable items to a private RFQ to approved vendors only", () => {
    const decision = choosePurchaseMode({ hasValidContractedPrice: false });
    expect(decision.mode).toBe("PRIVATE_RFQ");
    expect(decision.inviteCap).toBe(5);
    expect(decision.compareOn).toBe("landed_cost");
    expect(decision.reason).toMatch(/approved vendors/);
  });

  it("makes emergencies a 2-hour landed-cost comparison", () => {
    const decision = choosePurchaseMode({ hasValidContractedPrice: true, isEmergency: true });
    expect(decision.mode).toBe("FAST_RFQ");
    expect(decision.responseWindowHours).toBe(2);
  });

  it("never treats an expired price as contracted", () => {
    const now = new Date("2026-11-17T10:00:00Z");
    expect(isPriceValidAt({ validFrom: new Date("2026-10-01T00:00:00Z"), validUntil: new Date("2026-11-01T00:00:00Z") }, now)).toBe(false);
    expect(isPriceValidAt({ validFrom: new Date("2026-10-01T00:00:00Z"), validUntil: null }, now)).toBe(true);
    expect(isPriceValidAt({ validFrom: new Date("2026-12-01T00:00:00Z"), validUntil: null }, now)).toBe(false);
  });
});
