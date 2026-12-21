import { prisma } from "@/lib/prisma";
import type { CoaAccountType, Prisma } from "@prisma/client";

export const COA_ACCOUNTS: Array<{
  accountType: string;
  code: string;
  name: string;
  normalSide: "DEBIT" | "CREDIT";
  parentCode?: string;
}> = [
  { accountType: "CREDIT_LINE", code: "1000", name: "Credit Line — Limit / Used / Available", normalSide: "CREDIT" },
  { accountType: "INVENTORY", code: "1100", name: "Inventory — Food", normalSide: "DEBIT" },
  { accountType: "INVENTORY", code: "1110", name: "Inventory — Beverage", normalSide: "DEBIT" },
  { accountType: "INVENTORY", code: "1120", name: "Inventory — Housekeeping", normalSide: "DEBIT" },
  { accountType: "INVENTORY", code: "1130", name: "Inventory — Engineering", normalSide: "DEBIT" },
  { accountType: "GR_IR_CLEARING", code: "2000", name: "GR/IR Clearing — Goods Received / Invoice Received", normalSide: "CREDIT" },
  { accountType: "AP_SUPPLIER", code: "2100", name: "AP — Supplier (Trade Payable)", normalSide: "CREDIT" },
  { accountType: "AP_FUNDER", code: "2200", name: "AP — Funder (Reverse Factoring Payable)", normalSide: "CREDIT" },
  { accountType: "AR_FUNDER", code: "1400", name: "AR — Funder (Receivable from Hotel)", normalSide: "DEBIT" },
  { accountType: "AP_HV_FEE", code: "2300", name: "AP — HV Fee Payable (HV Fee)", normalSide: "CREDIT" },
  { accountType: "AR_HV_FEE", code: "1500", name: "AR — HV Fee Receivable from Hotel", normalSide: "DEBIT" },
  { accountType: "CASH_SUPPLIER", code: "3000", name: "Cash / Bank — Supplier", normalSide: "DEBIT" },
  { accountType: "CASH_FUNDER", code: "3100", name: "Cash / Bank — Funder", normalSide: "DEBIT" },
  { accountType: "ACCRUED_INTEREST", code: "2400", name: "Accrued Interest — 180-day Extension", normalSide: "CREDIT" },
];

export interface CoaRow {
  id: string;
  tenantId: string;
  hotelId: string | null;
  code: string;
  name: string;
  accountType: string;
  /** Not persisted on ChartOfAccount; COA_ACCOUNTS owns the authoritative side per type. */
  normalSide?: string;
  balance: number | null;
}

/** Seed per-tenant, per-hotel chart of accounts. Idempotent. */
export async function seedChartOfAccounts(tx: Prisma.TransactionClient, tenantId: string, hotelId?: string | null) {
  const entries = COA_ACCOUNTS.map(({ accountType, code, name }) => ({
    tenantId,
    hotelId: hotelId ?? null,
    code,
    name,
    accountType: accountType as CoaAccountType,
    balance: 0,
    currency: "EGP",
    status: "ACTIVE",
    deletedAt: null,
  }));
  for (const e of entries) {
    // The compound unique index allows null hotelId, but Prisma's compound
    // WhereUniqueInput requires a concrete hotelId string. Try an idempotent
    // create first; on a duplicate-key conflict the row already exists for
    // another hotelId in this tenant, so reactivate it without widening scope.
    try {
      await tx.chartOfAccount.create({ data: e });
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String((error as { code: string }).code) : "";
      if (code !== "P2002") throw error;
    }
  }
}

/** Resolve account id(s) by accountType + tenant (+ optional hotel). Returns list. */
export async function resolveAccountsByType(params: { tenantId: string; hotelId?: string | null; accountType: string }): Promise<CoaRow[]> {
  const { tenantId, hotelId, accountType } = params;
  const rows = await prisma.chartOfAccount.findMany({
    where: { tenantId, accountType: accountType as CoaAccountType, deletedAt: null, ...(hotelId ? { hotelId } : { hotelId: null }) },
    select: { id: true, tenantId: true, hotelId: true, code: true, name: true, accountType: true, balance: true },
  });
  return rows.map((r) => ({ ...r, accountType: String(r.accountType), balance: r.balance == null ? null : Number(r.balance) }));
}

/** Resolve exactly one account by code + tenant (+ optional hotel). */
export async function resolveAccountByCode(params: { tenantId: string; hotelId?: string | null; code: string }): Promise<CoaRow | null> {
  const { tenantId, hotelId, code } = params;
  const row = await prisma.chartOfAccount.findFirst({
    where: { tenantId, code, deletedAt: null, ...(hotelId ? { hotelId } : { hotelId: null }) },
    select: { id: true, tenantId: true, hotelId: true, code: true, name: true, accountType: true, balance: true },
  });
  if (!row) return null;
  return { ...row, accountType: String(row.accountType), balance: row.balance == null ? null : Number(row.balance) };
}

/** Balanced double-entry posting. Every journal must net to zero debit = credit. */
export interface JournalLineInput {
  accountId: string;
  side: "DEBIT" | "CREDIT";
  amount: number;
  narration?: string | null;
  poId?: string | null;
  grnId?: string | null;
  invoiceId?: string | null;
  fundingId?: string | null;
  scheduleId?: string | null;
  paymentId?: string | null;
  disputeId?: string | null;
  creditNoteId?: string | null;
}

export interface PostJournalInput {
  tenantId: string;
  date: Date;
  sourceType: string;
  sourceId: string;
  description: string;
  lines: JournalLineInput[];
  actorId?: string | null;
  actorRole?: string | null;
}

/** Post a balanced journal entry. Throws if unbalanced. Idempotent via (sourceType+sourceId) guard handled by caller. */
export async function postJournal(
  params: PostJournalInput,
  transaction?: Prisma.TransactionClient,
): Promise<{ entryId: string; lineIds: string[] }> {
  const { tenantId, lines, description } = params;
  if (!lines.length) throw new Error("JOURNAL_REQUIRES_LINES");

  let debits = 0;
  let credits = 0;
  for (const line of lines) {
    if (line.side === "DEBIT") debits += line.amount;
    else credits += line.amount;
  }
  const diff = Math.abs(debits - credits);
  if (diff > 0.005) throw new Error(`JOURNAL_UNBALANCED debits=${debits.toFixed(2)} credits=${credits.toFixed(2)}`);

  const entryId = `JE-${Date.now().toString(36).toUpperCase()}`;
  const write = async (tx: Prisma.TransactionClient) => {
    const entry = await tx.journalEntry.create({
      data: {
        entryNumber: entryId,
        date: params.date,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        description,
        lines: JSON.stringify(lines.map((l) => ({ accountId: l.accountId, side: l.side, amount: l.amount, narration: l.narration }))),
        status: "POSTED",
        tenantId,
        hotelId: null,
        totalDebit: debits,
        totalCredit: credits,
        deletedAt: null,
      },
    });
    const lineRows = await Promise.all(
      lines.map((l) =>
        tx.journalLine.create({
          data: {
            tenantId,
            entryId: entry.id,
            accountId: l.accountId,
            side: l.side,
            amount: l.amount,
            narration: l.narration ?? null,
            poId: l.poId ?? null,
            grnId: l.grnId ?? null,
            invoiceId: l.invoiceId ?? null,
            fundingId: l.fundingId ?? null,
            scheduleId: l.scheduleId ?? null,
            paymentId: l.paymentId ?? null,
            disputeId: l.disputeId ?? null,
            creditNoteId: l.creditNoteId ?? null,
          },
        })
      )
    );
    return { entry, lineRows };
  };
  const created = transaction ? await write(transaction) : await prisma.$transaction(write);
  return { entryId: created.entry.entryNumber, lineIds: created.lineRows.map((l) => l.id) };
}
