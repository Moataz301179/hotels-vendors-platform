/**
 * Solver Layer B1b — FunderReadinessCheck -> factoring gate bridge.
 *
 * The licensed funder owns underwriting, limits and approval. This hook does
 * NOT make a credit decision, bind products to an order, or dispatch payment
 * (ADR-0002 recommend-only; no settlement initiation).
 *
 * It fires only on the recorded transition
 * `FunderReadinessCheck.status -> RESULT_RECORDED` with `resultStatus` set,
 * writes a single fail-closed bridge row, and records the gate outcome in the
 * hash-chained audit log via the existing factoring gate.
 *
 * Important (R-B1): a readiness check carries no invoice, ETA UUID, facility
 * status or supplier prices. When no real factoring context is supplied the
 * gate is therefore evaluated with an explicitly empty context, which the
 * existing gate blocks ("No ETA UUID bound"). We never fabricate those fields.
 * `persistDualPriceDecision` is deliberately NOT called at readiness stage:
 * there is no FactoringRequest row to persist onto.
 */

import { prisma } from "@/lib/prisma";
import {
  evaluateFactoringGate,
  type EvaluateFactoringGateParams,
} from "@/lib/fintech/factoring-gate";

export const READINESS_GATE_TRIGGER = "RESULT_RECORDED";
export const DLQ_DEADLINE_DAYS = 7;
export const DEFERRED_REASON =
  "No invoice/ETA context at readiness stage — factoring evaluation deferred to the invoice gate.";

export type ReadinessTransition = {
  tenantId: string;
  /** FunderReadinessCheck.id */
  readinessId: string;
  status: string;
  resultStatus: string | null;
  actorId: string | null;
  actorRole: string | null;
};

export type FactoringContext = Pick<
  EvaluateFactoringGateParams,
  | "entityId"
  | "etaUuid"
  | "etaAccepted"
  | "facilityStatus"
  | "alreadyFactorized"
  | "supplierCreditPrice"
  | "supplierCashPrice"
  | "supplierConfirmedConversion"
  | "invoiceAmount"
>;

export type ReadinessGateResult = {
  handled: boolean;
  outcome: "RELEASED" | "BLOCKED" | "SKIPPED";
  reason: string;
  rowId: string | null;
  auditEntryId: string | null;
  created: boolean;
};

function emptyContext(readinessId: string): FactoringContext {
  return {
    entityId: readinessId,
    etaUuid: null,
    etaAccepted: false,
    facilityStatus: "PENDING",
    alreadyFactorized: false,
    supplierCreditPrice: null,
    supplierCashPrice: null,
    supplierConfirmedConversion: false,
    invoiceAmount: 0,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

/**
 * Handle a FunderReadinessCheck transition. Idempotent: a second call for the
 * same readiness id returns the already-recorded row without writing again.
 */
export async function onReadinessResultRecorded(
  transition: ReadinessTransition,
  context: FactoringContext | null = null,
  now: Date = new Date()
): Promise<ReadinessGateResult> {
  const triggered =
    transition.status === READINESS_GATE_TRIGGER &&
    typeof transition.resultStatus === "string" &&
    transition.resultStatus.length > 0;

  if (!triggered) {
    return {
      handled: false,
      outcome: "SKIPPED",
      reason: "Not a RESULT_RECORDED transition with a resultStatus.",
      rowId: null,
      auditEntryId: null,
      created: false,
    };
  }

  const gateContext = context ?? emptyContext(transition.readinessId);
  // Explicit authority/identity fields come last so supplied context cannot
  // override them; this also keeps the transition's tenant as the boundary.
  const gate = await evaluateFactoringGate({
    ...gateContext,
    tenantId: transition.tenantId,
    entityId: transition.readinessId,
    actorId: transition.actorId,
    actorRole: transition.actorRole,
  });

  const outcome = gate.released ? "RELEASED" : "BLOCKED";
  const reason = context ? gate.decision.reason : DEFERRED_REASON;
  const deadlineAt =
    outcome === "BLOCKED" ? new Date(now.getTime() + DLQ_DEADLINE_DAYS * 86_400_000) : null;

  try {
    const row = await prisma.funderReadinessRow.create({
      data: {
        tenantId: transition.tenantId,
        funderReadinessId: transition.readinessId,
        status: READINESS_GATE_TRIGGER,
        gateOutcome: outcome,
        gateReason: reason,
        decidedAt: now,
        deadlineAt,
      },
    });
    return {
      handled: true,
      outcome,
      reason,
      rowId: row.id,
      auditEntryId: gate.auditEntryId,
      created: true,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await prisma.funderReadinessRow.findUnique({
        where: { funderReadinessId: transition.readinessId },
      });
      return {
        handled: true,
        outcome: (existing?.gateOutcome as "RELEASED" | "BLOCKED") ?? "BLOCKED",
        reason: existing?.gateReason ?? reason,
        rowId: existing?.id ?? null,
        auditEntryId: gate.auditEntryId,
        created: false,
      };
    }
    throw error;
  }
}
