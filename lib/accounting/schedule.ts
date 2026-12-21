import type { Prisma } from "@prisma/client";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { postJournal, seedChartOfAccounts } from "@/lib/accounting/chart-of-accounts";

export interface ScheduleEntryInput {
  tenantId: string;
  hotelId: string;
  invoiceId: string;
  fundingRequestId: string;
  scheduleType: "SCHEDULE_90" | "SCHEDULE_180";
  /** Invoice face value. The invoice row remains the amount authority. */
  amount: number;
  /** Monthly rate for months 4–6; 0.025 yields 107.5 per 100 at 180 days. */
  interestRate?: number;
}

export interface ScheduleCreationResult {
  scheduleId: string;
  scheduleType: "SCHEDULE_90" | "SCHEDULE_180";
  dueDate: string;
  amount: number;
  interestAccrued: number;
  scheduleLines: string[];
  idempotent: boolean;
}

/**
 * Create the dated repayment schedule and its accounting entries in the
 * caller's transaction. The unique sourceId guard makes a provider retry
 * return the existing schedule rather than duplicating the debt.
 */
export async function createSchedule(
  tx: Prisma.TransactionClient,
  params: ScheduleEntryInput,
): Promise<ScheduleCreationResult> {
  const { tenantId, hotelId, invoiceId, fundingRequestId, scheduleType, amount, interestRate = 0 } = params;
  if (!["SCHEDULE_90", "SCHEDULE_180"].includes(scheduleType)) throw new Error("INVALID_SCHEDULE_TYPE");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("SCHEDULE_AMOUNT_INVALID");
  if (scheduleType === "SCHEDULE_180" && (!Number.isFinite(interestRate) || interestRate < 0)) {
    throw new Error("SCHEDULE_INTEREST_RATE_INVALID");
  }

  const invoice = await tx.invoice.findFirst({
    where: { id: invoiceId, tenantId, hotelId, deletedAt: null },
    select: { id: true, issueDate: true, total: true },
  });
  if (!invoice) throw new Error("INVOICE_NOT_FOUND");
  const totalAmount = Number(invoice.total ?? amount);
  if (Math.round(totalAmount * 100) !== Math.round(amount * 100)) throw new Error("SCHEDULE_AMOUNT_MISMATCH");

  const existing = await tx.schedule.findFirst({
    where: { tenantId, hotelId, invoiceId, fundingId: fundingRequestId, deletedAt: null },
    select: { id: true, scheduleType: true, dueDate: true, amount: true, interestRate: true },
  });
  if (existing) {
    const base = Number(invoice.total ?? 0);
    const journal = await tx.journalEntry.findFirst({
      where: { tenantId, sourceType: "SCHEDULE_CREATED", sourceId: existing.id, deletedAt: null },
      select: { entryNumber: true },
    });
    return {
      scheduleId: existing.id,
      scheduleType: existing.scheduleType as "SCHEDULE_90" | "SCHEDULE_180",
      dueDate: existing.dueDate.toISOString(),
      amount: Number(existing.amount),
      interestAccrued: Math.max(0, Number(existing.amount) - base),
      scheduleLines: journal ? [journal.entryNumber] : [],
      idempotent: true,
    };
  }

  const dueDate = new Date(invoice.issueDate.getTime() + (scheduleType === "SCHEDULE_90" ? 90 : 180) * 86_400_000);
  // Monetary arithmetic stays in integer minor units. Converting the decimal
  // rate to basis points avoids float tails such as 75.00000000000001.
  const totalMinor = Math.round(totalAmount * 100);
  const rateBps = Math.round(interestRate * 10_000);
  const interestMinor = scheduleType === "SCHEDULE_180"
    ? Math.round(totalMinor * rateBps * 3 / 10_000)
    : 0;
  const interestAccrued = interestMinor / 100;
  const baseAmount = (totalMinor + interestMinor) / 100;

  await seedChartOfAccounts(tx, tenantId, null);
  // Accounting scope follows the existing accounting engine: the chart is
  // tenant-level. Hotel attribution remains on the schedule and audit record.
  const account = async (code: string) => tx.chartOfAccount.findFirst({
    where: { tenantId, hotelId: null, code, deletedAt: null },
    select: { id: true },
  });
  const [apFunder, arFunder, accruedInterest] = await Promise.all([
    account("2200"), account("1400"), account("2400"),
  ]);
  if (!apFunder || !arFunder || !accruedInterest) throw new Error("CHART_OF_ACCOUNT_MISSING");

  const schedule = await tx.schedule.create({
    data: {
      tenantId, hotelId, invoiceId, fundingId: fundingRequestId, scheduleType, dueDate,
      amount: baseAmount, interestRate: scheduleType === "SCHEDULE_180" ? interestRate : 0,
      paidAmount: 0, status: "ACTIVE",
    },
  });

  // The schedule records the debt transfer, not a second loan. For a 180-day
  // term the extension charge is capitalised into the funder payable and the
  // offsetting accrued-interest liability is cleared, keeping the journal
  // balanced. Interest is never added to the principal twice.
  const lines = [
    { accountId: arFunder.id, side: "DEBIT" as const, amount: totalAmount, narration: `Schedule ${scheduleType}: funder receivable from hotel ${totalAmount} EGP.` },
    { accountId: apFunder.id, side: "CREDIT" as const, amount: totalAmount, narration: `Schedule ${scheduleType}: AP funder recognised ${totalAmount} EGP.` },
    ...(interestAccrued > 0 ? [
      { accountId: accruedInterest.id, side: "DEBIT" as const, amount: interestAccrued, narration: `Schedule ${scheduleType}: accrued extension interest capitalised ${interestAccrued} EGP.` },
      { accountId: apFunder.id, side: "CREDIT" as const, amount: interestAccrued, narration: `Schedule ${scheduleType}: extension interest payable to funder ${interestAccrued} EGP.` },
    ] : []),
  ];
  const { entryId: journalNumber, lineIds } = await postJournal({
    tenantId, date: invoice.issueDate, sourceType: "SCHEDULE_CREATED", sourceId: schedule.id,
    description: `Payment schedule ${scheduleType} created. Due ${dueDate.toISOString()}. Amount ${baseAmount}. Interest ${interestAccrued}.`,
    lines,
  }, tx);
  const journal = await tx.journalEntry.findFirstOrThrow({ where: { tenantId, entryNumber: journalNumber }, select: { id: true } });
  await tx.accountingEvent.create({
    data: {
      eventType: "SCHEDULE_CREATED", tenantId, entityId: schedule.id, entityType: "SCHEDULE",
      actorId: "SYSTEM", actorRole: "SYSTEM", amount: baseAmount,
      metadata: { scheduleType, dueDate: dueDate.toISOString(), amount: totalAmount, interestAccrued },
      linkId: journal.id, sourceId: `INV-${invoiceId}`,
    },
  });
  await appendAuditEntry({
    entityName: "JOURNAL_ENTRY", entityId: journal.id, actionType: "POSTED", tenantId,
    actorId: null, actorRole: null,
    changes: { scheduleId: schedule.id, scheduleType, dueDate: dueDate.toISOString(), amount: baseAmount, interestAccrued },
  }, tx);

  return {
    scheduleId: schedule.id, scheduleType, dueDate: dueDate.toISOString(),
    amount: baseAmount, interestAccrued, scheduleLines: lineIds, idempotent: false,
  };
}

/**
 * Close the scheduled funder liability and receivable when the funder reports
 * the settlement. Individual allocation rows classify interest vs principal;
 * this single balanced journal records the actual close of both balances.
 */
export async function postScheduleSettlementJournal(
  tx: Prisma.TransactionClient,
  params: { tenantId: string; hotelId: string; scheduleId: string; paymentId: string; principalAmount: number },
): Promise<{ entryId: string; lineIds: string[] }> {
  if (!Number.isFinite(params.principalAmount) || params.principalAmount <= 0) throw new Error("SETTLEMENT_AMOUNT_INVALID");
  const account = async (code: string) => tx.chartOfAccount.findFirst({
    where: { tenantId: params.tenantId, hotelId: null, code, deletedAt: null },
    select: { id: true },
  });
  const [apFunder, arFunder] = await Promise.all([account("2200"), account("1400")]);
  if (!apFunder || !arFunder) throw new Error("CHART_OF_ACCOUNT_MISSING");
  return postJournal({
    tenantId: params.tenantId,
    date: new Date(),
    sourceType: "SCHEDULE_SETTLED",
    sourceId: params.paymentId,
    description: `Schedule ${params.scheduleId} settled. Funder payable and receivable closed for ${params.principalAmount} EGP.`,
    lines: [
      { accountId: apFunder.id, side: "DEBIT", amount: params.principalAmount, narration: "AP funder cleared on settlement." },
      { accountId: arFunder.id, side: "CREDIT", amount: params.principalAmount, narration: "Funder receivable cleared on settlement." },
    ],
  }, tx);
}

/** Update payment allocation for a payment. */
export interface PaymentAllocationInput {
  tenantId: string;
  hotelId: string;
  paymentId: string;
  scheduleId: string;
  allocationType: "INTEREST" | "HV_FEE" | "PRINCIPAL";
  amount: number;
}

/** Post one itemised payment allocation in the caller's transaction. */
export async function postPaymentAllocation(
  tx: Prisma.TransactionClient,
  params: PaymentAllocationInput,
): Promise<{ allocationId: string; remaining: number; idempotent: boolean }> {
  const { tenantId, hotelId, paymentId, scheduleId, allocationType, amount } = params;
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("ALLOCATION_AMOUNT_INVALID");
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${paymentId}:schedule:${scheduleId}`}, 0))`;
  // The allocation table has no tenant columns, so bind the schedule to the
  // caller's tenant/hotel before creating anything.
  const schedule = await tx.schedule.findFirst({ where: { id: scheduleId, tenantId, hotelId, deletedAt: null }, select: { id: true, amount: true, paidAmount: true } });
  if (!schedule) throw new Error("SCHEDULE_NOT_FOUND");
  const existing = await tx.paymentAllocation.findFirst({
    where: { paymentId, scheduleId, allocationType },
    select: { id: true },
  });
  if (existing) {
    return { allocationId: existing.id, remaining: Number(schedule.amount) - Number(schedule.paidAmount), idempotent: true };
  }
  const paidSoFar = Number(schedule.paidAmount ?? 0);
  const remaining = Number(schedule.amount ?? 0) - paidSoFar - amount;
  if (remaining < -0.005) throw new Error("ALLOCATION_EXCEEDS_SCHEDULE");

  const allocation = await tx.paymentAllocation.create({
    data: { paymentId, scheduleId, allocationType, amount, allocatedAt: new Date() },
  });
  await tx.schedule.update({
    where: { id: scheduleId },
    data: {
      paidAmount: { increment: amount },
      ...(Math.abs(remaining) <= 0.005 ? { status: "SETTLED" } : {}),
    },
  });
  await appendAuditEntry({
    entityName: "PAYMENT_ALLOCATION", entityId: allocation.id, actionType: "POSTED", tenantId,
    actorId: null, actorRole: null,
    changes: { paymentId, scheduleId, allocationType, amount, remaining: Math.max(0, remaining) },
  }, tx);
  return { allocationId: allocation.id, remaining: Math.max(0, remaining), idempotent: false };
}
