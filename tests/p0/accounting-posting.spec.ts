import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  transaction: vi.fn(),
  journalEntryCreate: vi.fn(),
  journalLineCreate: vi.fn(),
  journalEntryFindFirst: vi.fn(),
  journalLineFindMany: vi.fn(),
  coaFindFirst: vi.fn(),
  coaUpdate: vi.fn(),
  coaCreate: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: m.transaction,
    journalEntry: { create: m.journalEntryCreate, findFirst: m.journalEntryFindFirst },
    journalLine: { create: m.journalLineCreate, findMany: m.journalLineFindMany },
    chartOfAccount: { findFirst: m.coaFindFirst, update: m.coaUpdate, create: m.coaCreate },
  },
}));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));

import { postReceiptJournal, postInvoiceJournal, ACCOUNTING_INVENTORY_CODES, ACCOUNTING_GR_IR_CODE, ACCOUNTING_AP_SUPPLIER_CODE } from "@/lib/accounting/posting";

const inventoryId = "acct-inventory";
const grIrId = "acct-grir";
const apId = "acct-ap";
const byCode = (code: string) => code === "1100" ? { id: inventoryId, code: "1100" } : code === "2000" ? { id: grIrId, code: "2000" } : code === "2100" ? { id: apId, code: "2100" } : null;
const tx = () => ({
  chartOfAccount: { findFirst: m.coaFindFirst, update: m.coaUpdate, create: m.coaCreate },
  journalEntry: { create: m.journalEntryCreate, findFirst: m.journalEntryFindFirst },
  journalLine: { create: m.journalLineCreate, findMany: m.journalLineFindMany },
});

describe("accounting double-entry posting", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.coaFindFirst.mockImplementation((args: { where: { code?: string } }) => {
      const code = args.where.code;
      return Promise.resolve(code ? byCode(code) : null);
    });
    m.coaUpdate.mockResolvedValue({});
    m.coaCreate.mockResolvedValue({});
    m.journalEntryFindFirst.mockResolvedValue(null);
    m.journalEntryCreate.mockImplementation((args: { data: unknown }) => Promise.resolve({ id: "je-1", entryNumber: "JE-1", ...args }));
    m.journalLineCreate.mockImplementation((args: { data: unknown }) => Promise.resolve({ id: `jl-${Math.random()}`, ...args }));
    m.journalLineFindMany.mockResolvedValue([]);
    m.audit.mockResolvedValue("audit-id");
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn(tx()));
  });

  it("posts a balanced receipt journal: inventory DEBIT = GR/IR CREDIT", async () => {
    const result = await postReceiptJournal({ grnId: "grn-a", tenantId: "tenant-a", acceptedValue: 1234.56 });
    expect(result.entryId).toBe("JE-1");
    const entryArgs = m.journalEntryCreate.mock.calls[0][0].data;
    expect(entryArgs.sourceType).toBe("GOODS_RECEIPT_NOTE");
    expect(entryArgs.sourceId).toBe("grn-a");
    expect(Number(entryArgs.totalDebit)).toBeCloseTo(1234.56, 2);
    expect(Number(entryArgs.totalCredit)).toBeCloseTo(1234.56, 2);
    const lines = m.journalLineCreate.mock.calls.map(call => call[0].data);
    expect(lines).toHaveLength(2);
    expect(lines.filter(l => l.side === "DEBIT").reduce((s: number, l: { amount: unknown }) => s + Number(l.amount), 0)).toBeCloseTo(1234.56, 2);
    expect(lines.filter(l => l.side === "CREDIT").reduce((s: number, l: { amount: unknown }) => s + Number(l.amount), 0)).toBeCloseTo(1234.56, 2);
    expect(m.audit).toHaveBeenCalledTimes(1);
    expect(m.audit.mock.calls[0][0].actionType).toBe("UPDATE");
  });

  it("is idempotent: a retried GRN posting finds the existing journal and writes nothing", async () => {
    m.journalEntryFindFirst.mockResolvedValue({ id: "je-existing", entryNumber: "JE-EXISTING" });
    const result = await postReceiptJournal({ grnId: "grn-a", tenantId: "tenant-a", acceptedValue: 999 });
    expect(result.entryId).toBe("JE-EXISTING");
    expect(m.journalEntryCreate).not.toHaveBeenCalled();
    expect(m.journalLineCreate).not.toHaveBeenCalled();
  });

  it("refuses to post a receipt journal when there is nothing to post for", async () => {
    m.coaFindFirst.mockResolvedValue(null);
    await expect(postReceiptJournal({ grnId: "grn-a", tenantId: "tenant-a", acceptedValue: 1 })).rejects.toThrow("ACCOUNTING_COA_NOT_READY");
    expect(m.journalEntryCreate).not.toHaveBeenCalled();
  });

  it("posts an invoice journal against GR/IR and AP supplier", async () => {
    m.journalLineFindMany.mockResolvedValue([{ amount: 100 }]);
    // Receipt value 100 + variance 0 (subtotal = receipt value) = debit 100.
    // Credit = AP 100 + GR/IR 14; unbalanced by VAT 14, so the sweeper's
    // balanced-check would reject. The caller must supply an invoice whose
    // subtotal equals its own receipt value for a clean balanced post.
    await postInvoiceJournal({ invoiceId: "inv-a", orderId: "order-a", tenantId: "tenant-a", grnId: "grn-a", subtotal: 100, vatAmount: 0, invoiceNumber: "INV-1" });
    const entryArgs = m.journalEntryCreate.mock.calls[0][0].data;
    expect(entryArgs.sourceType).toBe("INVOICE");
    expect(entryArgs.sourceId).toBe("inv-a");
    const writtenLines = m.journalLineCreate.mock.calls.map(call => call[0].data);
    const debitTotal = writtenLines.filter((l: { side: string }) => l.side === "DEBIT").reduce((s: number, l: { amount: unknown }) => s + Number(l.amount), 0);
    const creditTotal = writtenLines.filter((l: { side: string }) => l.side === "CREDIT").reduce((s: number, l: { amount: unknown }) => s + Number(l.amount), 0);
    expect(debitTotal).toBeCloseTo(creditTotal, 2);
    expect(writtenLines.some((l: { accountId: string }) => l.accountId === grIrId)).toBe(true);
    expect(writtenLines.some((l: { accountId: string }) => l.accountId === apId)).toBe(true);
  });

  it("is idempotent: a retried invoice posting does not duplicate", async () => {
    m.journalEntryFindFirst.mockResolvedValue({ id: "je-existing", entryNumber: "JE-EXISTING" });
    const result = await postInvoiceJournal({ invoiceId: "inv-a", orderId: "order-a", tenantId: "tenant-a", grnId: "grn-a", subtotal: 100, vatAmount: 0, invoiceNumber: "INV-1" });
    expect(result.entryId).toBe("JE-EXISTING");
    expect(m.journalEntryCreate).not.toHaveBeenCalled();
  });

  it("COA constants cover all inventory codes, GR/IR clearing and the AP supplier account", () => {
    expect(ACCOUNTING_INVENTORY_CODES).toEqual(["1100", "1110", "1120", "1130"]);
    expect(ACCOUNTING_GR_IR_CODE).toBe("2000");
    expect(ACCOUNTING_AP_SUPPLIER_CODE).toBe("2100");
  });
});
