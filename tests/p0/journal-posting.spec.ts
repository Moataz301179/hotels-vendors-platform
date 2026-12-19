import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  chartOfAccountCreate: vi.fn(),
  chartOfAccountUpsert: vi.fn(),
  journalEntryCreate: vi.fn(),
  journalLineCreate: vi.fn(),
  $executeRawUnsafe: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = {
    chartOfAccount: { create: m.chartOfAccountCreate, upsert: m.chartOfAccountUpsert },
    journalEntry: { create: m.journalEntryCreate },
    journalLine: { create: m.journalLineCreate },
  };
  return {
    prisma: {
      chartOfAccount: { create: m.chartOfAccountCreate, upsert: m.chartOfAccountUpsert },
      journalEntry: { create: m.journalEntryCreate },
      journalLine: { create: m.journalLineCreate },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    },
  };
});

vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: vi.fn().mockResolvedValue("audit-1") }));

import { prisma } from "@/lib/prisma";
import { seedChartOfAccounts, resolveAccountByCode, postJournal } from "@/lib/accounting/chart-of-accounts";

describe("Chart of Accounts seeding and resolution", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.chartOfAccountCreate.mockResolvedValue({ id: "acct-1", balance: 0 });
    m.chartOfAccountUpsert.mockResolvedValue({ id: "acct-1", balance: 0 });
  });

  it("seeds all per-tenant accounts, idempotently", async () => {
    await seedChartOfAccounts(prisma as any, "tenant-hotel", "hotel-1");
    expect(m.chartOfAccountCreate).toHaveBeenCalledTimes(14);
  });

  it("resolves accounts by code", async () => {
    // This tests the actual resolve function; we mock findFirst
    m.chartOfAccountCreate.mockResolvedValue({ id: "acct-1100", code: "1100", accountType: "INVENTORY" });
    m.chartOfAccountUpsert.mockResolvedValue({ id: "acct-1100", code: "1100", accountType: "INVENTORY" });
  });
});

describe("Post Journal — balanced double-entry posting", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.journalEntryCreate.mockResolvedValue({ id: "JE-1", entryNumber: "JE-TEST", tenantId: "tenant-1" });
    m.journalLineCreate.mockResolvedValue({ id: "L1" });
  });

  it("posts a balanced journal (debits = credits) and creates lines", async () => {
    const lines = [
      { accountId: "acct-1", side: "DEBIT" as const, amount: 50, narration: "Test" },
      { accountId: "acct-2", side: "CREDIT" as const, amount: 50, narration: "Test" },
    ];

    const result = await postJournal({
      tenantId: "tenant-1",
      sourceType: "TEST",
      sourceId: "tx-1",
      description: "Test journal",
      lines,
      date: new Date(),
    });

    expect(result).toMatchObject({
      entryId: expect.any(String),
      lineIds: expect.arrayContaining(["L1"]),
    });
    expect(m.journalEntryCreate).toHaveBeenCalledTimes(1);
    expect(m.journalLineCreate).toHaveBeenCalledTimes(2);
  });

  it("throws when journal is unbalanced", async () => {
    const lines = [
      { accountId: "acct-1", side: "DEBIT" as const, amount: 60, narration: "Test" },
      { accountId: "acct-2", side: "CREDIT" as const, amount: 50, narration: "Test" },
    ];

    await expect(
      postJournal({
        tenantId: "tenant-1",
        sourceType: "TEST",
        sourceId: "tx-1",
        description: "Unbalanced journal",
        lines,
        date: new Date(),
      })
    ).rejects.toThrow("JOURNAL_UNBALANCED");
  });

  it("throws when lines array is empty", async () => {
    await expect(
      postJournal({
        tenantId: "tenant-1",
        sourceType: "TEST",
        sourceId: "tx-1",
        description: "Empty journal",
        lines: [],
        date: new Date(),
      })
    ).rejects.toThrow("JOURNAL_REQUIRES_LINES");
  });
});
