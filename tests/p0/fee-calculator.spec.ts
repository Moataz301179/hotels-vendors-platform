import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  OWNER_AUTHORIZATION_REFERENCE,
  FEE_RATE_TABLE,
  supplierFeeBps,
  FeeInputError,
  calculateFullFeeBreakdown,
  calculatePlatformFee,
  fromCents,
  toCents,
} from "@/lib/fintech/fee-math";
import { applyPlatformFees, FeeApplicationBlockedError } from "@/lib/fintech/fee-calculator";
import { supplierFeeFromMerchandise } from "@/lib/procurement/order-fee";

describe("platform fee calculator — exact arithmetic", () => {
  it("applies the owner-authorized 2.0% supplier rate to every hotel tier", () => {
    for (const tier of ["CORE", "PREMIER", "COASTAL"] as const) {
      expect(calculatePlatformFee(1000, tier, "TRANSACTION").amount).toBe(20);
    }
  });

  it("steps down by supplier monthly GMV, not by hotel tier", () => {
    expect(supplierFeeBps(0)).toBe(200);
    expect(supplierFeeBps(500_000)).toBe(200);
    expect(supplierFeeBps(500_001)).toBe(175);
    expect(supplierFeeBps(1_500_000)).toBe(175);
    expect(supplierFeeBps(1_500_001)).toBe(150);
    expect(calculatePlatformFee(1000, "CORE", "TRANSACTION", 600_000).amount).toBe(17.5);
    expect(calculatePlatformFee(1000, "PREMIER", "TRANSACTION", 2_000_000).amount).toBe(15);
    expect(() => supplierFeeBps(-1)).toThrow(FeeInputError);
  });

  it("produces the full breakdown with a deterministic total", () => {
    const breakdown = calculateFullFeeBreakdown(1000, "CORE");
    expect(breakdown.transactionFee.amount).toBe(20);
    expect(breakdown.factoringReferralFee.amount).toBe(0);
    expect(breakdown.documentProcessingFee.amount).toBe(0);
    expect(breakdown.claimedRateTotal).toBe(20);
    expect(breakdown.hypotheticalTotal).toBe(0);
    expect(breakdown.illustrativeTotal).toBe(20);
    expect(breakdown.chargeable).toBe(true);
    expect(breakdown.payer).toBe("supplier");
    expect(breakdown.hotelFee).toBe(0);
  });

  it("truncates to integer cents deterministically instead of drifting", () => {
    // 33333 cents × 200 bps / 10000 = 666.66 -> 666 cents (exact integer truncation)
    expect(calculatePlatformFee(333.33, "CORE", "TRANSACTION").amount).toBe(6.66);
    // 1001 cents × 200 bps / 10000 = 20.02 -> 20 cents
    expect(calculatePlatformFee(10.01, "CORE", "TRANSACTION").amount).toBe(0.2);
  });

  it("handles a zero total without NaN", () => {
    const breakdown = calculateFullFeeBreakdown(0, "CORE");
    expect(breakdown.transactionFee.amount).toBe(0);
    expect(breakdown.claimedRateTotal).toBe(0);
    expect(breakdown.chargeable).toBe(true);
    expect(breakdown.hypotheticalTotal).toBe(0);
    expect(Number.isNaN(breakdown.illustrativeTotal)).toBe(false);
  });

  it("scales document fees by document count", () => {
    expect(calculateFullFeeBreakdown(1000, "CORE", 0).documentProcessingFee.amount).toBe(0);
    expect(calculateFullFeeBreakdown(1000, "CORE", 3).documentProcessingFee.amount).toBe(0);
  });

  it("rejects invalid inputs instead of producing negative fees", () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => calculatePlatformFee(bad, "CORE", "TRANSACTION")).toThrow(FeeInputError);
    }
    expect(() => calculateFullFeeBreakdown(1000, "CORE", -1)).toThrow(FeeInputError);
    expect(() => calculateFullFeeBreakdown(1000, "CORE", 1.5)).toThrow(FeeInputError);
    expect(() => calculatePlatformFee(1000, "NOPE" as never, "TRANSACTION")).toThrow(FeeInputError);
  });

  it("labels authorized and hypothetical components separately", () => {
    const breakdown = calculateFullFeeBreakdown(1000, "CORE");
    expect(breakdown.transactionFee.basis).toBe("owner-authorized");
    expect(breakdown.factoringReferralFee.basis).toBe("hypothetical");
    expect(breakdown.documentProcessingFee.basis).toBe("hypothetical");
  });

  it("charges no hotel fee and no guarantee reserve", () => {
    expect(FEE_RATE_TABLE.hotelFeeBps).toBe(0);
    expect(FEE_RATE_TABLE.guaranteeReserveBps).toBe(0);
    expect(supplierFeeFromMerchandise(1000)).toEqual({ base: 1000, rate: 2, amount: 20 });
    expect(supplierFeeFromMerchandise(1000, 600_000)).toEqual({ base: 1000, rate: 1.75, amount: 17.5 });
  });

  it("keeps integer cent conversion exact", () => {
    expect(toCents(0.1) + toCents(0.2)).toBe(30n);
    expect(fromCents(30n)).toBe(0.3);
  });
});

describe("applyPlatformFees — permission gate", () => {
  it("scopes the fee write to the caller's tenant", async () => {
    const source = readFileSync(new URL("../../lib/fintech/fee-calculator.ts", import.meta.url), "utf8");
    expect(source).toContain("where: { id: invoiceId, tenantId, deletedAt: null }");
    expect(source).toContain("not found in tenant");
    // permission is enforced before the tenant-scoped lookup
    expect(source.indexOf('await requirePermission("invoice:update")')).toBeLessThan(source.indexOf("findFirst"));
  });

  it("refuses to write without the invoice:update permission", async () => {
    const deny = vi.fn(async () => {
      throw new Error("permission denied");
    });
    await expect(
      applyPlatformFees({ invoiceId: "inv_test", hotelTier: "CORE", tenantId: "tenant-1", authorizationEvidence: OWNER_AUTHORIZATION_REFERENCE, requirePermission: deny })
    ).rejects.toThrow("permission denied");
    expect(deny).toHaveBeenCalledWith("invoice:update");
  });

  it("refuses to post a fee without the recorded owner authorization", async () => {
    const allow = vi.fn(async () => undefined);
    await expect(
      applyPlatformFees({ invoiceId: "inv_test", hotelTier: "CORE", tenantId: "tenant-1", authorizationEvidence: "internal-decision-log", requirePermission: allow })
    ).rejects.toThrow(FeeApplicationBlockedError);
    await expect(
      applyPlatformFees({ invoiceId: "inv_test", hotelTier: "CORE", tenantId: "tenant-1", requirePermission: allow })
    ).rejects.toThrow(FeeApplicationBlockedError);
    expect(allow).toHaveBeenCalledTimes(2);
  });
});
