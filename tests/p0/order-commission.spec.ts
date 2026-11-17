import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));

import { computeOrderCommission, recordOrderCommission } from "@/lib/fintech/order-commission";

const tx = () => ({ platformCommission: { findUnique: m.findUnique, create: m.create } }) as never;

describe("marketplace commission", () => {
  beforeEach(() => { vi.resetAllMocks(); m.findUnique.mockResolvedValue(null); m.create.mockResolvedValue({}); m.audit.mockResolvedValue("a1"); });

  it("computes the 2.5% take-rate with two-decimal money math", () => {
    expect(computeOrderCommission(100_000)).toEqual({ rate: 0.025, grossAmount: 100_000, commission: 2_500, netAmount: 97_500 });
    expect(computeOrderCommission(1_234.57).commission).toBe(30.86);
  });

  it("rejects non-finite or negative gross amounts", () => {
    expect(() => computeOrderCommission(-5)).toThrow("INVALID_GROSS_AMOUNT");
    expect(() => computeOrderCommission(Number.NaN)).toThrow("INVALID_GROSS_AMOUNT");
  });

  it("records one commission per order, inside the caller's transaction, with audit", async () => {
    const result = await recordOrderCommission(tx(), { orderId: "ord-1", tenantId: "t1", supplierId: "s1", grossAmount: 50_000, currency: "EGP", actorId: "u1" });
    expect(result).toMatchObject({ commission: 1_250, netAmount: 48_750 });
    expect(m.create.mock.calls[0][0].data).toMatchObject({ orderId: "ord-1", rate: 0.025, grossAmount: 50_000, basis: "MARKETPLACE_ORDER_CONFIRMATION" });
    expect(m.audit).toHaveBeenCalledTimes(1);
  });

  it("is idempotent: a second confirmation write is a no-op", async () => {
    m.findUnique.mockResolvedValue({ id: "existing" });
    const result = await recordOrderCommission(tx(), { orderId: "ord-1", tenantId: "t1", supplierId: "s1", grossAmount: 50_000 });
    expect(result).toBeNull();
    expect(m.create).not.toHaveBeenCalled();
  });
});
