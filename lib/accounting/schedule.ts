import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { postJournal } from "@/lib/accounting/chart-of-accounts";

export interface ScheduleEntryInput {
  tenantId: string;
  hotelId: string;
  invoiceId: string;
  fundingRequestId: string;
  scheduleType: "SCHEDULE_90" | "SCHEDULE_180";
  amount: number; // base invoice total (e.g. 100)
  interestRate?: number; // annual rate, e.g. 0.02 for 2.5%/month on months 4-6
}

export interface ScheduleCreationResult {
  scheduleId: string;
  scheduleType: "SCHEDULE_90" | "SCHEDULE_180";
  dueDate: string;
  amount: number;
  interestAccrued: number;
  scheduleLines: string[];
}

/**
 * Create a payment schedule (90-day or 180-day) linked to invoice + funding.
 *
 * SCHEDULE_90:
 *   Due = invoice date + 90 days
 *   Amount = Invoice total (e.g. 100)
 *   Interest = 0 (no extension)
 *
 * SCHEDULE_180:
 *   Due = invoice date + 180 days
 *   Amount = 107.5 (100 base + 7.5 interest for months 4-6 at 2.5%/month)
 *   Interest = 7.5 (accrued over 3 months)
 *
 * Interest is NOT in the 90-day price. It accrues ONLY if extended.
 */
export async function createSchedule(params: ScheduleEntryInput): Promise<ScheduleCreationResult> {
  const { tenantId, hotelId, invoiceId, fundingRequestId, scheduleType, amount, interestRate = 0 } = params;

  // Read invoice to get issue date
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    select: { id: true, issueDate: true, hotelId: true, total: true },
  });
  if (!invoice) throw new Error("INVOICE_NOT_FOUND");
  if (invoice.hotelId !== hotelId) throw new Error("INVOICE_HOTEL_MISMATCH");

  const issueDate = invoice.issueDate;
  const totalAmount = Number(invoice.total ?? amount);

  // Compute schedule
  let scheduleType: "SCHEDULE_90" | "SCHEDULE_180";
  let dueDate: Date;
  let baseAmount: number;
  let interestAccrued = 0;

  if (scheduleType === "SCHEDULE_90") {
    scheduleType = "SCHEDULE_90";
    dueDate = new Date(issueDate.getTime() + 90 * 24 * 60 * 60 * 1000);
    baseAmount = totalAmount; // 100
  } else {
    scheduleType = "SCHEDULE_180";
    dueDate = new Date(issueDate.getTime() + 180 * 24 * 60 * 60 * 1000);
    // 2.5%/month for months 4-6 (3 months) → 0.025 * 3 * 100 = 7.5
    interestAccrued = interestRate * 3 * totalAmount;
    baseAmount = totalAmount + interestAccrued; // 107.5
  }

  const created = await prisma.$transaction(async (tx) => {
    // Insert schedule row
    const schedule = await tx.schedule.create({
      data: {
        tenantId,
        hotelId,
        invoiceId,
        fundingRequestId,
        scheduleType,
        dueDate,
        amount: baseAmount,
        interestRate: scheduleType === "SCHEDULE_180" ? interestRate : 0,
        paidAmount: 0,
        status: "ACTIVE",
      },
    });

    // Create journal entry for schedule
    const lines: { accountId: string; side: string; amount: number; narration?: string }[] = [
      // Hotel owes funder
      { accountId: "2200", side: "CREDIT", amount: totalAmount, narration: `Schedule ${scheduleType} created. Hotel owes funder ${totalAmount} EGP.` },
      // Funder receivable
      { accountId: "1400", side: "DEBIT", amount: totalAmount, narration: `Funder receivable from hotel ${totalAmount} EGP.` },
      // If 180: interest accrual
      ...(scheduleType === "SCHEDULE_180" && interestAccrued > 0
        ? [
            { accountId: "2400", side: "CREDIT", amount: interestAccrued, narration: `Interest accrued for 180-day extension: ${interestAccrued} EGP.` },
            { accountId: "1400", side: "DEBIT", amount: interestAccrued, narration: `Funder receivable interest from hotel ${interestAccrued} EGP.` },
          ]
        : []),
    ];

    const { entry, lineRows } = await postJournal({
      tenantId,
      sourceType: "SCHEDULE_CREATED",
      sourceId: schedule.id,
      description: `Payment schedule ${scheduleType} created. Due ${dueDate.toISOString()}. Amount ${baseAmount}. Interest ${interestAccrued}.`,
      lines,
    });

    // Record accounting event
    await tx.accountingEvent.create({
      data: {
        eventType: "SCHEDULE_CREATED",
        tenantId,
        entityId: schedule.id,
        entityType: "SCHEDULE",
        actorId: null,
        actorRole: null,
        amount: baseAmount,
        metadata: { scheduleType, dueDate, amount, interestAccrued },
        linkId: entry.id,
        sourceId: `INV-${invoiceId}`,
      },
    });

    // Audit
    await appendAuditEntry({
      entityName: "JOURNAL_ENTRY",
      entityId: entry.id,
      actionType: "POSTED",
      tenantId,
      actorId: null,
      actorRole: null,
      changes: { scheduleId: schedule.id, scheduleType, dueDate: dueDate.toISOString(), amount: baseAmount, interestAccrued },
    }, tx);

    return { schedule, entry, lineRows };
  });

  return {
    scheduleId: created.schedule.id,
    scheduleType: created.schedule.scheduleType as any,
    dueDate: created.schedule.dueDate.toISOString(),
    amount: Number(created.schedule.amount ?? 0),
    interestAccrued,
    scheduleLines: created.lineRows.map((l) => l.id),
  };
}

/** Update payment allocation for a payment */
export interface PaymentAllocationInput {
  tenantId: string;
  paymentId: string;
  scheduleId: string;
  allocationType: "INTEREST" | "HV_FEE" | "PRINCIPAL";
  amount: number;
}

/** Post payment allocation (Interest → HV Fee → Principal). */
export async function postPaymentAllocation(params: PaymentAllocationInput): Promise<{ allocationId: string; remaining: number }> {
  const { tenantId, paymentId, scheduleId, allocationType, amount } = params;

  const schedule = await prisma.schedule.findUnique({
    where: { id: scheduleId },
    select: { id: true, amount: true, paidAmount: true, interestRate: true },
  });
  if (!schedule) throw new Error("SCHEDULE_NOT_FOUND");

  const paidSoFar = Number(schedule.paidAmount ?? 0);
  const totalAmount = Number(schedule.amount ?? 0);

  // Compute remaining
  const remaining = totalAmount - paidSoFar - amount;
  if (remaining < 0) {
    throw new Error(`ALLOCATION_EXCEEDS_SCHEDULE remaining=${remaining}`);
  }

  const created = await prisma.$transaction(async (tx) => {
    // Record allocation
    const allocation = await tx.paymentAllocation.create({
      data: {
        paymentId,
        scheduleId,
        allocationType,
        amount,
        allocatedAt: new Date(),
      },
    });

    // Update schedule paidAmount
    await tx.schedule.update({
      where: { id: scheduleId },
      data: { paidAmount: paidSoFar + amount },
    });

    // Create journal entry for allocation
    const lines: { accountId: string; side: string; amount: number; narration?: string }[] = [];
    if (allocationType === "INTEREST") {
      // Interest → accrued interest account
      lines.push({ accountId: "2400", side: "DEBIT", amount, narration: `Interest paid ${amount} EGP.` });
    } else if (allocationType === "HV_FEE") {
      // HV Fee → AP HV Fee Payable
      lines.push({ accountId: "2300", side: "DEBIT", amount, narration: `HV fee paid ${amount} EGP.` });
    } else if (allocationType === "PRINCIPAL") {
      // Principal → AP Funder (pay down funder)
      lines.push({ accountId: "2200", side: "DEBIT", amount, narration: `Principal paid to funder ${amount} EGP.` });
      lines.push({ accountId: "1400", side: "CREDIT", amount, narration: `Funder receivable reduced by ${amount} EGP.` });
    }
    // Balanced entry (each debit has equal credit)
    // For simplicity, if principal: debit AP Funder + credit AR Funder
    // For interest: debit accrued interest + credit cash
    // For HV fee: debit AP HV fee + credit cash
    if (lines.length === 0) throw new Error("INVALID_ALLOCATION_TYPE");
    for (const l of lines) {
      if (l.side === "DEBIT") {
        lines.push({ accountId: "1400", side: "CREDIT", amount, narration: `Cash / bank account credited by ${amount}.` });
      }
    }

    const { entry, lineRows } = await postJournal({
      tenantId,
      sourceType: "PAYMENT_ALLOCATED",
      sourceId: paymentId,
      description: `Payment ${paymentId} allocated to schedule ${scheduleId}. Type: ${allocationType}. Amount ${amount}. Remaining: ${remaining}.`,
      lines,
    });

    // Record accounting event
    await tx.accountingEvent.create({
      data: {
        eventType: "PAYMENT_ALLOCATED",
        tenantId,
        entityId: paymentId,
        entityType: "PAYMENT",
        actorId: null,
        actorRole: null,
        amount,
        metadata: { scheduleId, allocationType, remaining },
        linkId: entry.id,
        sourceId: paymentId,
      },
    });

    return { allocation, entry, lineRows };
  });

  return {
    allocationId: created.allocation.id,
    remaining,
  };
}