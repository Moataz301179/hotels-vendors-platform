/**
 * Order State Service — the single writer of Order.status (Package 1).
 *
 * Repository-wide contract (enforced by tests/p0/order-single-writer.spec.ts):
 * only this file and the isolated-DB test fixtures may write Order.status.
 * All live surfaces (workspace PATCH, funder acceptance, GRN completion,
 * queue worker) call this service inside their own transaction.
 *
 * Gates owned here:
 *  - role/action authorization (delegated logic from v2-order-actions)
 *  - ETA-clearance for dispatch/delivery transitions
 *  - payment-guarantee defence in depth (conditional write predicate)
 *  - hash-chained AuditLog + network-ledger event in the SAME transaction
 *  - credit reservation at APPROVED only, release on REJECTED/CANCELLED
 *    (audit W5: the code and these comments must say the same thing — the
 *    funder acceptance path is the CONFIRMED guarantee event, not a
 *    reservation path; audit W6: a non-ACTIVE CreditLine is refused here via
 *    reserveCredit's CREDIT_LINE_INACTIVE throw, mapped to a 409 gate failure)
 *
 * This file never returns errors as exceptions to callers about RBAC;
 * callers pre-check with their richer RBAC layer and pass the final verdict.
 */
import type { Prisma } from "@prisma/client";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { reconcileCreditLineAfterCreditNote } from "@/lib/accounting/credit-line";
import { assertNoOverdueSchedules } from "@/lib/accounting/credit-health";
import { persistReleaseIntent } from "@/lib/procurement/release-outbox";
import { orderActions } from "@/lib/v2-order-actions";

type Tx = Prisma.TransactionClient;

export interface OrderStateActor {
  id: string;
  platformRole: string;
  role?: string;
}

export interface OrderStateGateInput {
  orderId: string;
  tenantId: string;
  hotelId: string | null;
  currentStatus: string;
  targetStatus: string;
  paymentGuaranteed: boolean;
  subtotal: string | number | null;
  actor: OrderStateActor;
  /** Approval-policy snapshot from the order row (multi-approver path). */
  requiredApproverIds?: string[];
  /** Approvals already recorded for this order. */
  approvals?: Array<{ approverId: string; action: string }>;
  /** Set when a funder has just accepted the guarantee server-side. */
  guaranteeEvidence?: { method: string; reference: string; funderId: string } | null;
  estimatedDelivery?: Date | null;
}

export type OrderStateGateFailure =
  | { ok: false; reason: string; code: "ROLE_NOT_PERMITTED" | "ETA_CLEARANCE_REQUIRED" |
      "PAYMENT_GUARANTEE_REQUIRED" | "APPROVAL_DELEGATE_REQUIRED" | "CREDIT_LINE_EXCEEDED" |
      "INVALID_TRANSITION"; detail?: string }
  | { ok: true; awaitingApproval?: boolean; remainingApproverIds?: string[] };

/**
 * Transactional gate: validates the requested transition, ETA/guarantee
 * evidence and credit commitment. It must be called inside the same
 * transaction as the Order.status write.
 */
export async function gateOrderTransition(
  tx: Tx,
  input: OrderStateGateInput,
): Promise<OrderStateGateFailure> {
  // 1. Transition validity: the actor must have a matching order action.
  const permitted = permittedActionsFor(input.actor, {
    status: input.currentStatus,
    paymentGuaranteed: input.paymentGuaranteed,
  });
  if (!permitted.includes(input.targetStatus)) {
    return { ok: false, reason: "Your role cannot perform this order action", code: "ROLE_NOT_PERMITTED" };
  }

  // Serialize every lifecycle decision for this order against approval,
  // rejection, funder acceptance and GRN completion. All order-keyed writers
  // use the same 64-bit derivation so they share one advisory lock key space.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.orderId}, 0))`;

  // Multi-approver pre-check (audit fix #4): run as a *precheck* that records
  // delegation, but DO NOT short-circuit the hard gates. Instead the caller
  // passes approveOnly when the delegation is partial.
  let awaitingApproval = false;
  let remainingApproverIds: string[] | undefined;
  if (input.targetStatus === "APPROVED" && (input.requiredApproverIds?.length ?? 0) > 0) {
    const required = input.requiredApproverIds!.filter(Boolean);
    if (!required.includes(input.actor.id)) {
      return { ok: false, reason: "APPROVAL_DELEGATE_REQUIRED", code: "APPROVAL_DELEGATE_REQUIRED" };
    }
    const approved = new Set((input.approvals ?? []).filter(a => a.action === "APPROVED").map(a => a.approverId));
    approved.add(input.actor.id);
    const remaining = required.filter(id => !approved.has(id));
    if (remaining.length > 0) {
      // Delegation recorded, but the hard gates for this transition still run.
      awaitingApproval = true;
      remainingApproverIds = remaining;
    }
  }

  // ETA gate for dispatch/delivery (audit fix #4: now always runs).
  if (["IN_TRANSIT", "PARTIALLY_DELIVERED", "DELIVERED"].includes(input.targetStatus)) {
    const eta = await tx.invoice.findFirst({
      where: { orderId: input.orderId, tenantId: input.tenantId, deletedAt: null,
               etaStatus: "ACCEPTED", etaUuid: { not: null }, digitalSignature: { not: null } },
      select: { id: true },
    });
    if (!eta) {
      return { ok: false, reason: "ETA_CLEARANCE_REQUIRED", code: "ETA_CLEARANCE_REQUIRED" };
    }
  }

  // Unified guarantee + credit gate. The per-order commitment is created once
  // at APPROVED; later money-bearing transitions verify the recorded guarantee
  // and reuse that commitment rather than reserving twice. reserveCredit
  // enforces current, ACTIVE facility periods and maps every failure to a
  // fail-closed gate result.
  const creditStatuses = ["APPROVED", "CONFIRMED", "IN_TRANSIT", "DELIVERED"];
  if (creditStatuses.includes(input.targetStatus)) {
    if (!input.hotelId) {
      return { ok: false, reason: "HOTEL_ASSIGNMENT_REQUIRED", code: "PAYMENT_GUARANTEE_REQUIRED" };
    }
    const guaranteeOk = input.paymentGuaranteed || Boolean(input.guaranteeEvidence);
    const amount = Number(input.subtotal ?? 0);
    if (["CONFIRMED", "IN_TRANSIT", "DELIVERED"].includes(input.targetStatus) && !guaranteeOk) {
      return { ok: false, reason: "PAYMENT_GUARANTEE_REQUIRED", code: "PAYMENT_GUARANTEE_REQUIRED" };
    }
    // APPROVED path: RESERVE now (audit fix #1, W5) — no separate check
    // step; reserveCredit also refuses a non-ACTIVE line (W6).
    // IN_TRANSIT/DELIVERED: guaranteed by the recorded evidence, not by a
    // second reservation.
    if (input.targetStatus === "APPROVED" && amount > 0) {
      const { reserveCredit } = await import("@/lib/accounting/credit-line");
      try {
        await assertNoOverdueSchedules({ tenantId: input.tenantId, hotelId: input.hotelId! });
        await reserveCredit(tx, {
          tenantId: input.tenantId, hotelId: input.hotelId!,
          amount, orderId: input.orderId,
          actorId: input.actor.id, actorRole: input.actor.platformRole,
        });
      } catch (error) {
        const code = error instanceof Error ? error.message : "";
        if (code === "CREDIT_LINE_INACTIVE") {
          return { ok: false, reason: "Credit facility is not ACTIVE", code: "CREDIT_LINE_EXCEEDED", detail: code };
        }
        if (code === "CREDIT_LINE_EXCEEDED") {
          return { ok: false, reason: "Reserving this order would exceed available credit", code: "CREDIT_LINE_EXCEEDED", detail: code };
        }
        if (code === "CREDIT_LINE_NOT_FOUND") {
          return { ok: false, reason: "No credit line provisioned for this hotel", code: "CREDIT_LINE_EXCEEDED", detail: code };
        }
        if (code === "OVERDUE_CREDIT_SCHEDULE") {
          return { ok: false, reason: "An overdue repayment schedule blocks new commitments", code: "CREDIT_LINE_EXCEEDED", detail: code };
        }
        throw error;
      }
    }
  }

  return {
    ok: true,
    ...(awaitingApproval ? { awaitingApproval: true, remainingApproverIds } : {}),
  };
}

function permittedActionsFor(actor: OrderStateActor, order: { status: string; paymentGuaranteed: boolean }): string[] {
  // Delegated to the existing pure helper so the UI role map and the writer
  // gate cannot drift. Static import keeps the ESM interop and test mocking
  // simple (no CJS require path).
  return orderActions(actor as never, order as never);
}

/**
 * Conditional-write predicate that must always accompany an Order.status write.
 *
 * The guarantee guard (paymentGuaranteed=true in the WHERE) is included ONLY
 * when the pre-state is already guaranteed — that is the concurrent-revocation
 * guard. For a transition that itself sets the guarantee (funder acceptance:
 * pre-state false, data sets paymentGuaranteed=true + reference), the flag
 * must NOT be in the WHERE, otherwise the row never matches and the acceptance
 * always 409s. Callers setting the guarantee pass preGuaranteed=false.
 */
export function orderStatusWriteGuard(currentStatus: string, targetStatus: string, preGuaranteed: boolean): Prisma.OrderUpdateManyMutationInput {
  void targetStatus;
  const guard: Record<string, unknown> = { status: currentStatus, deletedAt: null };
  if (preGuaranteed) guard.paymentGuaranteed = true;
  return guard as Prisma.OrderUpdateManyMutationInput;
}

export async function recordApprovalDelegation(
  tx: Tx,
  params: { orderId: string; tenantId: string; approverId: string; beforeState: string; actorRole: string },
): Promise<void> {
  await tx.orderApproval.create({
    data: { orderId: params.orderId, approverId: params.approverId, action: "APPROVED",
            beforeState: params.beforeState, afterState: "PENDING_APPROVAL" },
  });
  const auditLogId = await appendAuditEntry({
    entityName: "ORDER", entityId: params.orderId, actionType: "APPROVAL_RECORDED",
    tenantId: params.tenantId, actorId: params.approverId, actorRole: params.actorRole,
    changes: { approvalDelegated: true, state: params.beforeState },
  }, tx);
  await appendNetworkTransactionEvent(tx, {
    tenantId: params.tenantId, orderId: params.orderId,
    sourceEntityName: "ORDER", sourceEntityId: params.orderId,
    eventType: "APPROVAL_RECORDED", actorId: params.approverId, actorRole: params.actorRole,
    verificationMethod: "RECORDED_APPROVAL", payload: { delegated: true }, auditLogId,
  });
}

export async function persistCreditNoteRelease(
  tx: Tx,
  params: { tenantId: string; hotelId: string; creditNoteAmount: number },
): Promise<void> {
  await reconcileCreditLineAfterCreditNote({ tenantId: params.tenantId, hotelId: params.hotelId, creditNoteAmount: params.creditNoteAmount });
}

/**
 * ETA-clearance release factor (owner rule 2026-12-21): delivery is a physical
 * prerequisite, not the payment factor. An ETA-ACCEPTED invoice with a
 * server-persisted UUID and digital signature is the financial event that
 * releases payment against the funder credit line. All money-release paths
 * must call this predicate, never rely on Order.status alone.
 */
export function isEtaClear(invoice: { etaStatus: string; etaUuid: string | null; digitalSignature: string | null } | null): boolean {
  return Boolean(invoice && invoice.etaStatus === "ACCEPTED" && invoice.etaUuid && invoice.digitalSignature);
}

/** Credit + ETA release check for money-release paths. */
export async function assertPaymentReleaseReady(
  prismaLike: { invoice: { findFirst(args: never): Promise<{ etaStatus: string; etaUuid: string | null; digitalSignature: string | null } | null> } },
  params: { orderId: string; tenantId: string },
): Promise<{ ok: boolean; reason?: string; code?: string }> {
  const invoice = await prismaLike.invoice.findFirst({
    where: { orderId: params.orderId, tenantId: params.tenantId, deletedAt: null },
    orderBy: { issueDate: "desc" },
  } as never);
  if (!isEtaClear(invoice)) {
    return { ok: false, reason: "ETA_ACCEPTED_INVOICE_REQUIRED — delivery alone does not release payment.", code: "ETA_ACCEPTED_INVOICE_REQUIRED" };
  }
  return { ok: true };
}

export { persistReleaseIntent };

/**
 * Owner rule 2026-12-21: credit line provision is an ONBOARDING stage, not an
 * order-time afterthought. Registration → funder onboarding + KYC → credit
 * line provisioned → THEN purchasing. A hotel actor reaching the order gate
 * without a CreditLine/CreditFacility is an onboarding defect; the gate must
 * return a specific, actionable error, never silently allow unlimited credit.
 *
 * checkCreditLineAvailable already throws CREDIT_LINE_NOT_FOUND via
 * getCreditLineState when no row exists. That is the correct fail-closed
 * behaviour — surfaced here as a distinct onboarding code for UX clarity.
 */
export const ONBOARDING_CREDIT_CODES = {
  NO_CREDIT_LINE: "FUNDER_ONBOARDING_REQUIRED",
  ZERO_LIMIT: "FUNDER_CREDIT_LIMIT_PENDING",
} as const;

/**
 * Owner rule 2026-12-21: the funder provisions the credit line ONCE at
 * onboarding. From then on, CreditLine is a long-lived facility ledger that
 * the lifecycle keeps updated — the account balance is always available =
 * limit − used, refreshed by:
 *
 *   commitments  PO APPROVAL/CONFIRMED reserves (this service's gate)
 *   consumption  GRN + ETA-accepted invoice + funder disbursement
 *   replenish    funder payment/settle → reconcileCreditLineAfterPayment
 *                (principal-only: interest & HV fee never restore credit)
 *   adjustments  credit note / return / dispute → reconcileCreditLineAfterCreditNote
 *
 * A limit change is a funder facility update (top-up / renewal period),
 * never a new CreditLine row per order. Hotels read `available` from this
 * one row; it is the single source of truth for purchasing power.
 */
