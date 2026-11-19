import { prisma } from "@/lib/prisma";

/** Per-account figure roll-up for the finance ledger report. */
export interface AccountRollup {
  accountType: string;
  code: string;
  name: string;
  balance: number;
  entries: number;
  debits: number;
  credits: number;
}

export interface FinanceLedgerSummary {
  tenantId: string;
  hotelId: string | null;
  byAccount: AccountRollup[];
  totals: {
    totalPurchases: number;
    totalInterest: number;
    totalHVCharges: number;
    totalFunderPrincipal: number;
    availableCredit: number;
  };
  purchasesByCategory: Array<{ category: string; total: number }>;
  generatedAt: string;
}

function parseDecimal(value: unknown): number {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Ledger summary — recomputed from journals on every read (single source of truth).
 * Balanced double-entry guarantees consistency without stored cached state.
 */
export async function getLedgerSummary(params: { tenantId: string; hotelId?: string | null }): Promise<FinanceLedgerSummary> {
  const { tenantId, hotelId } = params;

  const accounts = await prisma.chartOfAccount.findMany({
    where: { tenantId, deletedAt: null, ...(hotelId ? { hotelId } : { hotelId: null }) },
    select: { id: true, accountType: true, code: true, name: true, balance: true },
  });

  const lines = await prisma.journalLine.findMany({
    where: {
      tenantId,
      chartOfAccount: {
        tenantId,
        deletedAt: null,
        ...(hotelId ? { hotelId } : { hotelId: null }),
      },
    },
    include: { chartOfAccount: { select: { id: true, code: true, name: true, accountType: true } } },
    orderBy: { createdAt: "desc" },
  });

  const rollups: Record<string, AccountRollup> = {};
  for (const acct of accounts) {
    rollups[acct.id] = {
      accountType: String(acct.accountType),
      code: acct.code,
      name: acct.name,
      balance: parseDecimal(acct.balance),
      entries: 0,
      debits: 0,
      credits: 0,
    };
  }

  let totalPurchases = 0;
  let totalInterest = 0;
  let totalHVCharges = 0;
  let totalFunderPrincipal = 0;
  let availableCredit = 0;

  const categoryTotals: Record<string, number> = {};

  for (const line of lines) {
    const acct = rollups[line.accountId];
    if (acct) {
      const amount = parseDecimal(line.amount);
      acct.entries += 1;
      if (line.side === "DEBIT") acct.debits += amount;
      else acct.credits += amount;
    }

    const acctType = String(line.chartOfAccount.accountType);
    switch (acctType) {
      case "INVENTORY":
        if (line.side === "DEBIT") totalPurchases += parseDecimal(line.amount);
        break;
      case "ACCRUED_INTEREST":
        if (line.side === "CREDIT") totalInterest += parseDecimal(line.amount);
        break;
      case "AP_HV_FEE":
        if (line.side === "CREDIT") totalHVCharges += parseDecimal(line.amount);
        break;
      case "AP_FUNDER":
        if (line.side === "CREDIT") totalFunderPrincipal += parseDecimal(line.amount);
        else totalFunderPrincipal -= parseDecimal(line.amount);
        break;
      case "CREDIT_LINE":
        if (line.side === "CREDIT") availableCredit += parseDecimal(line.amount);
        else availableCredit -= parseDecimal(line.amount);
        break;
    }

    if (acctType === "INVENTORY" && line.side === "DEBIT" && line.chartOfAccount.code) {
      const code = line.chartOfAccount.code;
      categoryTotals[code] = (categoryTotals[code] ?? 0) + parseDecimal(line.amount);
    }
  }

  return {
    tenantId,
    hotelId: hotelId ?? null,
    byAccount: Object.values(rollups),
    totals: {
      totalPurchases: Number(totalPurchases.toFixed(2)),
      totalInterest: Number(totalInterest.toFixed(2)),
      totalHVCharges: Number(totalHVCharges.toFixed(2)),
      totalFunderPrincipal: Number(totalFunderPrincipal.toFixed(2)),
      availableCredit: Number(availableCredit.toFixed(2)),
    },
    purchasesByCategory: Object.entries(categoryTotals).map(([category, total]) => ({ category, total: Number(total.toFixed(2)) })),
    generatedAt: new Date().toISOString(),
  };
}