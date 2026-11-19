import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  factorRequestUpdate: vi.fn(),
  factorRequestFind: vi.fn(),
  chartFindFirst: vi.fn(),
  chartCreate: vi.fn(),
  journalEntryCreate: vi.fn(),
  journalLineCreate: vi.fn(),
  accountingEventCreate: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = {
    factoringRequest: { update: m.factorRequestUpdate },
    accountingEvent: { create: m.accountingEventCreate },
    journalEntry: { create: m.journalEntryCreate },
    journalLine: { create: m.journalLineCreate },
  };
  return {
    prisma: {
      factoringRequest: { findFirst: m.factorRequestFind, update: m.factorRequestUpdate },
      chartOfAccount: { findFirst: m.chartFindFirst, create: m.chartCreate },
      journalEntry: { create: m.journalEntryCreate },
      journalLine: { create: m.journalLineCreate },
      accountingEvent: { create: m.accountingEventCreate },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    },
  };
});

vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));

import { postFundingJournal } from "@/lib/accounting/funding";

function accountByCode(code: string) {
  return {
    id: `acct-${code}`,
    tenantId: "tenant-1",
    hotelId: "hotel-1",
    code,
    name: `Account ${code}`,
    accountType: code === "2100" ? "AP_SUPPLIER" : code === "2200" ? "AP_FUNDER" : code === "1400" ? "AR_FUNDER" : "CASH_FUNDER",
    balance: 0,
  };
}

describe("Funding liability-transfer engine", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.chartFindFirst.mockImplementation(async ({ where }: any) => {
      const code = where?.code;
      return code ? accountByCode(code) : null;
    });
    m.journalEntryCreate.mockResolvedValue({ id: "JE-FUND-1" });
    m.journalLineCreate.mockResolvedValue({ id: "JL-1" });
    m.factorRequestUpdate.mockResolvedValue({ id: "funding-1" });
    m.accountingEventCreate.mockResolvedValue({ id: "AE-1" });
    m.audit.mockResolvedValue("audit-1");
  });

  it("posts AP Supplier -> AP Funder liability transfer with disclosure", async () => {
    const result = await postFundingJournal({
      tenantId: "tenant-1",
      hotelId: "hotel-1",
      invoiceId: "inv-1",
      fundingRequestId: "funding-1",
      supplierAmount: 88,
      hvFeeAmount: 1.76,
      totalHotelPrice: 100,
    });

    expect(result.transferredFrom).toBe("Supplier");
    expect(result.transferredTo).toBe("Funder");
    expect(result.disclosure).toContain("Liability transfer");
    expect(result.disclosure).toContain("AP Funder");
    expect(result.disclosure).toContain("debt did not disappear");
    expect(m.journalEntryCreate).toHaveBeenCalledTimes(1);
    expect(m.factorRequestUpdate).toHaveBeenCalledWith({
      where: { id: "funding-1" },
      data: expect.objectContaining({ status: "DISBURSED", disbursedAt: expect.any(Date) }),
    });
  });

  it("records the liability reclassification in the journal narration", async () => {
    const result = await postFundingJournal({
      tenantId: "tenant-1",
      hotelId: "hotel-1",
      invoiceId: "inv-1",
      fundingRequestId: "funding-1",
      supplierAmount: 88,
      hvFeeAmount: 1.76,
      totalHotelPrice: 100,
    });

    const journalLines = m.journalLineCreate.mock.calls.map((call) => call[0].data.narration);
    expect(journalLines.some((n) => String(n).includes("liability") || String(n).includes("transferred"))).toBe(true);
    expect(result.hotelNowOwes).toContain("AP Funder");
  });
});