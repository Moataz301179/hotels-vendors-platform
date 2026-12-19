/**
 * GRN + Invoice → double-entry journal posting.
 * HotelsVendors Accounting Wiring Layer
 *
 * Two postings, at two commercial checkpoints, using the existing COA:
 *
 *  1. GOODS RECEIPT (on accepted GRN):
 *       DEBIT  1100-1130 INVENTORY   (accepted quantity value)
 *       CREDIT 2000 GR/IR Clearing   (same)
 *
 *  2. INVOICE RECORD (on invoice POST):
 *       DEBIT  2000 GR/IR Clearing   (receipt value)
 *       DEBIT  1100-1130 INVENTORY   (variance, if total > receipt value)
 *       CREDIT 2100 AP — Supplier    (invoice subtotal, VAT excluded)
 *       CREDIT 2000 GR/IR Clearing   (VAT handled separately for now)
 *
 * Accounts are seeded idempotently per tenant via `seedChartOfAccounts`
 * before any posting so a tenant with no prior journaling history can start
 * recording the moment the first GRN lands. Idempotency: each posting is
 * keyed on `JournalEntry.sourceId` which is `${grnId}` or `${invoiceId}` —
 * a retried call returns the existing entry instead of duplicating it.
 */

import { prisma } from "@/lib/prisma";
import { postJournal, seedChartOfAccounts } from "@/lib/accounting/chart-of-accounts";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export const ACCOUNTING_INVENTORY_CODES = ["1100", "1110", "1120", "1130"] as const;
export const ACCOUNTING_GR_IR_CODE = "2000";
export const ACCOUNTING_AP_SUPPLIER_CODE = "2100";

type JournalAmount = { accountId: string; code: string; side: "DEBIT" | "CREDIT"; amount: number; narration?: string };

async function ensureCoa(tenantId: string) {
  try {
    await prisma.$transaction(async (tx) => seedChartOfAccounts(tx, tenantId, null));
  } catch (error) {
    // A tenant whose COA is already seeded will hit a unique constraint and
    // throw a Prisma P2002. That is an expected idempotency path, not a failure.
    const code = typeof error === "object" && error && "code" in error ? String((error as { code: string }).code) : "";
    if (code !== "P2002") throw error;
  }
}

function inventoryCodeForCategory(category?: string | null): string {
  switch (category?.toUpperCase()) {
    case "BEVERAGES": return "1110";
    case "HOUSEKEEPING": return "1120";
    case "ENGINEERING": return "1130";
    default: return "1100";
  }
}

async function resolveInventoryAccount(tenantId: string, category?: string | null) {
  await ensureCoa(tenantId);
  const code = inventoryCodeForCategory(category);
  const { resolveAccountByCode } = await import("./chart-of-accounts");
  return resolveAccountByCode({ tenantId, code });
}

async function findByCode(tenantId: string, code: string) {
  const { resolveAccountByCode } = await import("./chart-of-accounts");
  return resolveAccountByCode({ tenantId, code });
}

export interface ReceiptJournalInput {
  grnId: string;
  tenantId: string;
  acceptedValue: number;
  /** Optional primary category of the receipt, used to pick 1100-1130. */
  category?: string | null;
  /** Supplier-provided invoice subtotal reference, if already issued. */
  narration?: string | null;
}

/**
 * Post the inventory debit + GR/IR credit for an accepted goods receipt.
 * Idempotent: a GRN whose `JournalEntry.sourceId` already carries its id is
 * returned unchanged (no duplicate line).
 */
export async function postReceiptJournal(input: ReceiptJournalInput): Promise<{ entryId: string }> {
  await ensureCoa(input.tenantId);
  const existing = await prisma.journalEntry.findFirst({
    where: { tenantId: input.tenantId, sourceType: "GOODS_RECEIPT_NOTE", sourceId: input.grnId, deletedAt: null },
    select: { entryNumber: true, id: true },
  });
  if (existing) return { entryId: existing.entryNumber };

  const inventoryAcct = await resolveInventoryAccount(input.tenantId, input.category);
  const grIrAcct = await findByCode(input.tenantId, ACCOUNTING_GR_IR_CODE);
  if (!inventoryAcct || !grIrAcct) throw new Error("ACCOUNTING_COA_NOT_READY");

  const lines: JournalAmount[] = [
    { accountId: inventoryAcct.id, code: inventoryAcct.code, side: "DEBIT", amount: input.acceptedValue, narration: input.narration ?? undefined },
    { accountId: grIrAcct.id, code: grIrAcct.code, side: "CREDIT", amount: input.acceptedValue, narration: input.narration ?? undefined },
  ];
  const { entryId, lineIds } = await postJournal({
    tenantId: input.tenantId,
    date: new Date(),
    sourceType: "GOODS_RECEIPT_NOTE",
    sourceId: input.grnId,
    description: `Goods receipt ${input.grnId.slice(-8)} value received into inventory`,
    lines: lines.map(line => ({
      accountId: line.accountId,
      side: line.side,
      amount: line.amount,
      narration: line.narration,
      grnId: input.grnId,
    })),
  });

  await appendAuditEntry({
    entityName: "GOODS_RECEIPT_NOTE",
    entityId: input.grnId,
    actionType: "UPDATE",
    tenantId: input.tenantId,
    actorId: "ACCOUNTING",
    actorRole: "SYSTEM",
    changes: { event: "RECEIPT_JOURNAL_POSTED", journalEntryNumber: entryId, inventoryLineIds: lineIds, acceptedValue: input.acceptedValue },
  });
  return { entryId };
}

export interface InvoiceJournalInput {
  invoiceId: string;
  orderId: string;
  tenantId: string;
  grnId?: string | null;
  /** Supplier-stated invoice subtotal, exclusive of VAT. */
  subtotal: number;
  /** Supplier-stated VAT amount; posted on GR/IR like the receipt value. */
  vatAmount: number;
  invoiceNumber: string;
  category?: string | null;
}

/**
 * Post the GR/IR clearing + AP supplier entry when a supplier invoice is recorded.
 * Idempotent: a retried call on the same `invoiceId` returns the existing entry.
 */
export async function postInvoiceJournal(input: InvoiceJournalInput): Promise<{ entryId: string }> {
  await ensureCoa(input.tenantId);
  const existing = await prisma.journalEntry.findFirst({
    where: { tenantId: input.tenantId, sourceType: "INVOICE", sourceId: input.invoiceId, deletedAt: null },
    select: { entryNumber: true, id: true },
  });
  if (existing) return { entryId: existing.entryNumber };

  const grIrAcct = await findByCode(input.tenantId, ACCOUNTING_GR_IR_CODE);
  const apSupplierAcct = await findByCode(input.tenantId, ACCOUNTING_AP_SUPPLIER_CODE);
  if (!grIrAcct || !apSupplierAcct) throw new Error("ACCOUNTING_COA_NOT_READY");

  // Receipt value already in inventory; the invoice total may differ (pricing
  // variation) — that difference lands in inventory as a revaluation, not as AP.
  let receiptValue = 0;
  if (input.grnId) {
    const receiptLines = await prisma.journalLine.findMany({
      where: { entryId: { not: undefined }, grnId: input.grnId, side: "DEBIT" },
      select: { amount: true },
      take: 1,
    });
    receiptValue = receiptLines.reduce((sum, line) => sum + Number(line.amount ?? 0), 0);
  }
  // Variance is price movement against the recorded receipt value: the
  // difference between what the supplier invoices for goods alone (the
  // subtotal, VAT excluded) and what has already been received into
  // inventory. VAT is credited to GR/IR separately.
  const variance = Math.max(0, input.subtotal - receiptValue);
  const inventoryAcct = variance > 0 ? await resolveInventoryAccount(input.tenantId, input.category) : null;

  const lines: JournalAmount[] = [];
  if (receiptValue > 0) {
    lines.push({ accountId: grIrAcct.id, code: grIrAcct.code, side: "DEBIT", amount: receiptValue, narration: "Clearing receipt value against invoice" });
  }
  // Total debits = receipt value + any price variance.
  // Total credits = AP supplier credit (subtotal) + GR/IR credit (VAT).
  // postJournal() rejects an unbalanced journal, so the two sides must match.
  const totalDebits = receiptValue + variance;
  const totalCreditsTarget = input.subtotal + input.vatAmount;
  if (!Number.isFinite(totalDebits) || !Number.isFinite(totalCreditsTarget)) {
    throw new Error("ACCOUNTING_ENTRY_NOT_FINITE");
  }
  if (variance > 0 && inventoryAcct) {
    lines.push({ accountId: inventoryAcct.id, code: inventoryAcct.code, side: "DEBIT", amount: variance, narration: "Price variance revaluation" });
  }
  // The GR/IR clearing account is the tax-neutral bucket: the invoice total
  // (subtotal + VAT, the commercial value the hotel owes) clears here, against
  // the receipt value and any variance already on the debit side. The AP
  // supplier line carries the invoice subtotal.
  if (input.subtotal > 0) {
    lines.push({ accountId: apSupplierAcct.id, code: apSupplierAcct.code, side: "CREDIT", amount: input.subtotal, narration: input.invoiceNumber });
  }
  if (input.vatAmount > 0) {
    lines.push({ accountId: grIrAcct.id, code: grIrAcct.code, side: "CREDIT", amount: input.vatAmount, narration: `VAT · ${input.invoiceNumber}` });
  }
  // Variance is a price revaluation for inventory accounting only; it stays
  // on the debit side and does not change the credit side here.
  const { entryId, lineIds } = await postJournal({
    tenantId: input.tenantId,
    date: new Date(),
    sourceType: "INVOICE",
    sourceId: input.invoiceId,
    description: `Invoice ${input.invoiceNumber} posted against order ${input.orderId.slice(-8)}`,
    lines: lines.map(line => ({
      accountId: line.accountId,
      side: line.side,
      amount: line.amount,
      narration: line.narration,
      invoiceId: input.invoiceId,
      grnId: input.grnId ?? undefined,
    })),
  });

  await appendAuditEntry({
    entityName: "INVOICE",
    entityId: input.invoiceId,
    actionType: "UPDATE",
    tenantId: input.tenantId,
    actorId: "ACCOUNTING",
    actorRole: "SYSTEM",
    changes: { event: "INVOICE_JOURNAL_POSTED", journalEntryNumber: entryId, lineIds, subtotal: input.subtotal, vatAmount: input.vatAmount, variance },
  });
  return { entryId };
}
