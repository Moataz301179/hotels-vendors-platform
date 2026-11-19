import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { postJournal, resolveAccountByCode } from "@/lib/accounting/chart-of-accounts";

/**
 * Funding (disbursement) engine for reverse factoring.
 *
 * Hotel owes Supplier 88 → Funder pays Supplier 88 → Hotel now owes Funder 88.
 * The debt does NOT disappear; it transfers. This engine records BOTH sides:
 *   - Hotel liability transfer: AP Supplier (down) → AP Funder (up)
 *   - Funder disbursement: AR Funder (up) → Cash Funder (down)
 *
 * Journal (balanced):
 *   Dr AP — Supplier      88  (close supplier liability)
 *   Cr AP — Funder        88  (open funder liability — hotel now owes funder)
 *   Dr AR — Funder        88  (funder receivable from hotel)
 *   Cr Cash — Funder      88  (funder paid supplier)
 *
 * If you close AP Supplier and DON'T open AP Funder, you hide debt. This
 * journal is the control that forces the liability to be visible.
 */

export interface FundingEntryInput {
  tenantId: string;
  hotelId: string | null;
  invoiceId: string;
  fundingRequestId: string;
  supplierAmount: number;
  hvFeeAmount: number;
  totalHotelPrice: number;
}

export interface FundingPostResult {
  journalEntryId: string;
  lineIds: string[];
  transferredFrom: string;
  transferredTo: string;
  hotelNowOwes: string;
  disclosure: string;
}

export async function postFundingJournal(params: FundingEntryInput): Promise<FundingPostResult> {
  const { tenantId, hotelId, invoiceId, fundingRequestId, supplierAmount, hvFeeAmount, totalHotelPrice } = params;

  const apSupplier = await resolveAccountByCode({ tenantId, code: "2100" });
  const apFunder = await resolveAccountByCode({ tenantId, code: "2200" });
  const arFunder = await resolveAccountByCode({ tenantId, code: "1400" });
  const cashFunder = await resolveAccountByCode({ tenantId, code: "3100" });

  if (!apSupplier || !apFunder || !arFunder || !cashFunder) {
    throw new Error("CHART_OF_ACCOUNT_MISSING");
  }

  const lines = [
    { accountId: apSupplier.id, side: "DEBIT", amount: supplierAmount, narration: `Funding close: invoice ${invoiceId} — AP Supplier ${supplierAmount} EGP closed; liability transfers to funder.` },
    { accountId: apFunder.id, side: "CREDIT", amount: supplierAmount, narration: `Funding open: invoice ${invoiceId} — AP Funder ${supplierAmount} EGP opened; hotel now owes funder.` },
    { accountId: arFunder.id, side: "DEBIT", amount: supplierAmount, narration: `Funder receivable: hotel ${tenantId} owes funder ${supplierAmount} EGP for invoice ${invoiceId}.` },
    { accountId: cashFunder.id, side: "CREDIT", amount: supplierAmount, narration: `Funder paid supplier ${supplierAmount} EGP on hotel's behalf for invoice ${invoiceId}.` },
  ];

  let debits = 0;
  let credits = 0;
  for (const l of lines) {
    if (l.side === "DEBIT") debits += l.amount;
    else credits += l.amount;
  }
  if (Math.abs(debits - credits) > 0.005) {
    throw new Error(`FUNDING_JOURNAL_UNBALANCED debits=${debits} credits=${credits}`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const { entryId: _entryId, lineIds } = await postJournal({
      tenantId,
      sourceType: "FUNDING_DISBURSE",
      sourceId: fundingRequestId,
      description: `Reverse factoring: invoice ${invoiceId} disbursed. Supplier ${supplierAmount}, HV fee ${hvFeeAmount}, total ${totalHotelPrice}. Liability transferred Supplier → Funder.`,
      lines,
    });

    await tx.factoringRequest.update({
      where: { id: fundingRequestId },
      data: { status: "DISBURSED", disbursedAt: new Date(), partnerResponse: JSON.stringify({ lifecycle: "DISBURSED", supplierAmount, hvFeeAmount, totalHotelPrice, transferredFrom: "Supplier", transferredTo: "Funder" }) },
    });

    await tx.accountingEvent.create({
      data: {
        eventType: "FUNDING_DISBURSED",
        tenantId,
        entityId: fundingRequestId,
        entityType: "FACTORING_REQUEST",
        actorId: null,
        actorRole: null,
        amount: supplierAmount + hvFeeAmount,
        metadata: { invoiceId, supplierAmount, hvFeeAmount, totalHotelPrice },
        linkId: _entryId,
        sourceId: `INV-${invoiceId}`,
      },
    });

    await appendAuditEntry({
      entityName: "FACTORING_REQUEST",
      entityId: fundingRequestId,
      actionType: "POSTED",
      tenantId,
      actorId: null,
      actorRole: null,
      changes: { invoiceId, fundingRequestId, supplierAmount, hvFeeAmount, totalHotelPrice, transferredFrom: "Supplier", transferredTo: "Funder" },
    }, tx);

    return { _entryId, lineIds };
  });

  const disclosure = `Liability transfer: Hotel's AP Supplier of ${supplierAmount} EGP has been reclassified to AP Funder of ${supplierAmount} EGP. The debt did not disappear; it moved from the supplier to the external funder (IFRS / FASB ASU 2022-04 disclosure required).`;
  return {
    journalEntryId: result._entryId,
    lineIds: result.lineIds,
    transferredFrom: "Supplier",
    transferredTo: "Funder",
    hotelNowOwes: `AP Funder ${supplierAmount} EGP`,
    disclosure,
  };
}

/**
 * Post the HV fee accrual (separate from supplier payout).
 * Balanced: AR — HV Fee (receivable, debit) / AP — HV Fee Payable (credit).
 */
export async function postHVFeeJournal(params: {
  tenantId: string;
  hotelId: string | null;
  invoiceId: string;
  hvFeeAmount: number;
}): Promise<{ journalEntryId: string; lineIds: string[]; disclosure: string }> {
  const { tenantId, hotelId, invoiceId, hvFeeAmount } = params;

  const apHvPayable = await resolveAccountByCode({ tenantId, code: "2300" });
  const arHvReceivable = await resolveAccountByCode({ tenantId, code: "1500" });

  if (!apHvPayable || !arHvReceivable) throw new Error("CHART_OF_ACCOUNT_MISSING_HV");

  const lines = [
    { accountId: arHvReceivable.id, side: "DEBIT", amount: hvFeeAmount, narration: `HV fee receivable ${hvFeeAmount} EGP from hotel for invoice ${invoiceId}.` },
    { accountId: apHvPayable.id, side: "CREDIT", amount: hvFeeAmount, narration: `AP HV Fee payable ${hvFeeAmount} EGP accrued on invoice ${invoiceId}.` },
  ];

  let debits = 0;
  let credits = 0;
  for (const l of lines) {
    if (l.side === "DEBIT") debits += l.amount;
    else credits += l.amount;
  }
  if (Math.abs(debits - credits) > 0.005) {
    throw new Error(`HV_FEE_JOURNAL_UNBALANCED debits=${debits} credits=${credits}`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const { entryId, lineIds } = await postJournal({
      tenantId,
      sourceType: "HV_FEE_ACCRUE",
      sourceId: invoiceId,
      description: `HV fee ${hvFeeAmount} EGP accrued on invoice ${invoiceId}. Separate from supplier payout.`,
      lines,
    });

    await appendAuditEntry({
      entityName: "JOURNAL_ENTRY",
      entityId: entryId,
      actionType: "POSTED",
      tenantId,
      actorId: null,
      actorRole: null,
      changes: { invoiceId, hvFeeAmount, accruedBy: "hotel" },
    }, tx);

    return { entryId, lineIds };
  });

  const disclosure = `HV fee ${hvFeeAmount} EGP accrued. Separate from funder payout; hotel pays HV on its own schedule (90/180 days). No netting against supplier payout.`;
  return {
    journalEntryId: result.entryId,
    lineIds: result.lineIds,
    disclosure,
  };
}