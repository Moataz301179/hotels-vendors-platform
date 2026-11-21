import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ order: vi.fn(), invoice: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findFirst: m.order }, invoice: { findFirst: m.invoice } } }));

import { verifyGuaranteeEvidence } from "@/lib/fintech/guarantee-evidence";

const args = {
  orderId: "order-1",
  tenantId: "hotel-1",
  method: "DIRECT" as const,
  referenceCode: "BANK-987654",
};

const clearedInvoice = {
  id: "inv-1",
  etaUuid: "8f3c1e2a-1234-4abc-8def-1234567890ab",
  total: "1000.00",
  currency: "EGP",
};

describe("verifyGuaranteeEvidence (G10)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.order.mockResolvedValue({ id: "order-1", total: "1000.00", currency: "EGP" });
    m.invoice.mockResolvedValue(clearedInvoice);
  });

  it("requires a concrete verifier reference", async () => {
    const result = await verifyGuaranteeEvidence({ ...args, referenceCode: "" });
    expect(result).toMatchObject({ ok: false, code: "GUARANTEE_REFERENCE_REQUIRED" });
    expect(m.invoice).not.toHaveBeenCalled();
  });

  it("rejects when no ETA-cleared, signed invoice is bound to the order", async () => {
    m.invoice.mockResolvedValue(null);
    const result = await verifyGuaranteeEvidence(args);
    expect(result).toMatchObject({ ok: false, code: "ETA_CLEARANCE_REQUIRED" });
  });

  it("rejects a currency mismatch", async () => {
    m.invoice.mockResolvedValue({ ...clearedInvoice, currency: "USD" });
    const result = await verifyGuaranteeEvidence(args);
    expect(result).toMatchObject({ ok: false, code: "GUARANTEE_CURRENCY_MISMATCH" });
  });

  it("rejects an amount mismatch", async () => {
    m.invoice.mockResolvedValue({ ...clearedInvoice, total: "1200.00" });
    const result = await verifyGuaranteeEvidence(args);
    expect(result).toMatchObject({ ok: false, code: "GUARANTEE_AMOUNT_MISMATCH" });
  });

  it("accepts a tenant-bound, ETA-cleared invoice with matching amount and currency", async () => {
    const result = await verifyGuaranteeEvidence(args);
    expect(result).toEqual({
      ok: true,
      etaValidated: true,
      invoiceId: "inv-1",
      etaUuid: clearedInvoice.etaUuid,
      referenceCode: "BANK-987654",
      method: "DIRECT",
    });
    expect(m.invoice).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        orderId: "order-1",
        tenantId: "hotel-1",
        etaStatus: "ACCEPTED",
      }),
    }));
  });
});
