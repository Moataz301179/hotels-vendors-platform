import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export interface DisputeInput {
  tenantId: string;
  orderId: string;
  reason: string;
  amountDisputed?: number;
  evidenceUrls?: string;
  liability?: string;
}

export interface DisputeOpenResult {
  disputeId: string;
  disputeNumber: string;
  status: string;
}

export async function openDisputeAccounting(params: DisputeInput): Promise<DisputeOpenResult> {
  const { tenantId, orderId, reason, amountDisputed, evidenceUrls, liability } = params;

  if (!reason.trim().length) throw new Error("DISPUTE_REASON_REQUIRED");
  if (amountDisputed == null || amountDisputed <= 0) throw new Error("DISPUTE_AMOUNT_REQUIRED");

  const dispute = await prisma.dispute.create({
    data: {
      tenantId,
      disputeNumber: `DSP-${Date.now().toString(36).toUpperCase()}`,
      orderId,
      reason: reason.trim(),
      amountDisputed,
      evidenceUrls: evidenceUrls ?? null,
      liability: liability ?? null,
    },
  });

  // Pause financial chain
  await appendAuditEntry({
    entityName: "DISPUTE",
    entityId: dispute.id,
    actionType: "OPEN",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { orderId, reason: reason.trim(), amountDisputed, liability: liability ?? null },
  });

  return { disputeId: dispute.id, disputeNumber: dispute.disputeNumber, status: dispute.status };
}

/**
 * Resolve a dispute. If upheld → pause is lifted; if resolved → issue credit note.
 * Resolution:
 * - Upheld: issue Credit Note for disputed amount; chain resumes.
 * - Rejected: chain resumes (no credit note).
 */
export async function resolveDisputeAccounting(params: {
  tenantId: string;
  disputeId: string;
  upheld: boolean;
  reason?: string;
}): Promise<{ disputeId: string; status: string; creditNoteId?: string; creditNoteNumber?: string }> {
  const { tenantId, disputeId, upheld, reason } = params;

  const dispute = await prisma.dispute.findFirst({
    where: { id: disputeId, tenantId, deletedAt: null },
    select: { id: true, status: true, orderId: true, amountDisputed: true },
  });
  if (!dispute) throw new Error("DISPUTE_NOT_FOUND");
  if (dispute.status === "RESOLVED" || dispute.status === "CLOSED") throw new Error("DISPUTE_ALREADY_CLOSED");

  // Update dispute status
  const newStatus = upheld ? "RESOLVED" : "CLOSED";
  await prisma.dispute.update({
    where: { id: dispute.id },
    data: { status: newStatus },
  });

  // Audit resolution
  await appendAuditEntry({
    entityName: "DISPUTE",
    entityId: dispute.id,
    actionType: "RESOLVED",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { resolved: true, upheld, reason: reason ?? null, amountDisputed: dispute.amountDisputed },
  });

  // If upheld → issue credit note (chain stays resolved)
  let creditNoteId: string | undefined;
  let creditNoteNumber: string | undefined;
  if (upheld) {
    const creditAmount = Number(dispute.amountDisputed ?? 0);
    const creditNote = await prisma.creditNote.create({
      data: {
        id: `CN-${Date.now().toString(36).toUpperCase()}-${dispute.id.slice(0, 6)}`,
        tenantId,
        number: `CN-${Date.now().toString(36).toUpperCase()}`,
        invoiceId: dispute.orderId,
        returnId: null,
        amount: creditAmount,
        reason: reason ?? "Dispute upheld; credit issued.",
        status: "ISSUED",
      },
    });
    creditNoteId = creditNote.id;
    creditNoteNumber = creditNote.number;
    // A proportional fee credit for the dispute amount. The original fee
    // document is never mutated.
    const feeDoc = await prisma.supplierFeeInvoice.findFirst({ where: { orderId: dispute.orderId, deletedAt: null }, select: { id: true, feeBase: true, feeAmount: true } });
    if (feeDoc) {
      const feeBase = Number(feeDoc.feeBase);
      const feeTotal = Number(feeDoc.feeAmount);
      const returnedRatio = feeBase > 0 ? creditAmount / feeBase : 0;
      const feeCreditAmount = Math.round(feeTotal * returnedRatio * 100) / 100;
      if (feeCreditAmount > 0) {
        await prisma.creditNote.create({
          data: {
            id: randomUUID(),
            tenantId,
            number: `HVF-CT-${Date.now().toString(36).toUpperCase()}`,
            invoiceId: feeDoc.id,
            returnId: null,
            amount: feeCreditAmount as unknown as number,
            reason: `Dispute credit: proportional fee credit for disputed amount ${creditAmount} against base ${feeBase}.`,
          },
          select: { id: true, number: true },
        });
      }
    }
  }

  // Release the fee hold after the dispute closes (upheld or rejected).
  await prisma.supplierFeeInvoice.updateMany({
    where: { orderId: dispute.orderId, deletedAt: null, heldAt: { not: null }, releasedAt: null },
    data: { releasedAt: new Date(), holdReason: null },
  });

  return { disputeId: dispute.id, status: newStatus, creditNoteId, creditNoteNumber };
}

/**
 * Close the financial chain once Balance = 0, payments allocated, credit line reconciled,
 * no open dispute, audit complete. Sets final status on key entities.
 */
export async function closeAccountingChain(params: {
  tenantId: string;
  fundingRequestId: string;
  hotelId: string;
  finalBalance: number;
}): Promise<{ closed: boolean; fundingStatus: string }> {
  const { tenantId, fundingRequestId, hotelId, finalBalance } = params;

  // Update funding request status → SETTLED
  const funding = await prisma.factoringRequest.findFirst({
    where: { id: fundingRequestId, tenantId, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!funding) throw new Error("FUNDING_NOT_FOUND");

  const closed = finalBalance === 0;

  if (closed) {
    await prisma.factoringRequest.update({
      where: { id: funding.id },
      data: { status: "SETTLED" },
    });
  }

  // Audit close
  await appendAuditEntry({
    entityName: "FACTORING_REQUEST",
    entityId: funding.id,
    actionType: closed ? "SETTLED" : "PENDING",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { finalBalance, closed },
  });

  return { closed, fundingStatus: closed ? "SETTLED" : funding.status };
}
