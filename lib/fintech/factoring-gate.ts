/**
 * Factoring Gate — enforcement point for the dual-price engine.
 *
 * HotelsVendors is a technical data orchestrator: it does NOT hold, transfer or
 * lend cash. This gate runs BEFORE any disbursement instruction is sent to a
 * licensed factoring partner. It reads the recorded prices on the order line,
 * runs the dual-price decision, writes the decision result, and either releases
 * or blocks the automated 48h supplier payment.
 *
 * Rules enforced here (not in the UI):
 *   - Automation negotiates on the CASH price only.
 *   - If the supplier gave only a CREDIT price, convert at the 12% buffer and
 *     require supplier confirmation before factoring.
 *   - If the resolved buffer < 8%, block factoring entirely.
 *   - Cash-only quotes never factor.
 *   - ETA UUID + facility status are checked by the ETA invoice gate; this gate
 *     receives their result and refuses without them.
 *
 * Every outcome is hash-chain audited. No gate result is a payment itself — it
 * only authorises or refuses a payment instruction.
 */

import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import {
  resolveDualPrice,
  decideAutomation,
  type DualPriceResult,
  type AutomationDecision,
} from "@/lib/fintech/dual-price-engine";
import { getDualPriceBufferSettings, type DualPriceBufferSettings } from "./buffer-settings";

export const LIABILITY_DISCLAIMER =
  "Hotels Vendors operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.";

export interface FactoringGateResult {
  decision: AutomationDecision;
  price: DualPriceResult;
  released: boolean;
  auditEntryId: string | null;
  disclaimer: string;
}

export class FactoringGateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FactoringGateError";
  }
}

export interface EvaluateFactoringGateParams {
  tenantId: string;
  entityId: string;
  actorId: string | null;
  actorRole: string | null;
  /** ETA UUID bound to the invoice + its clearance status (from the ETA gate). */
  etaUuid: string | null;
  etaAccepted: boolean;
  /** Hotel credit facility status — ACTIVE required (Prisma enum has no APPROVED). */
  facilityStatus: "PENDING" | "ACTIVE" | "REJECTED" | "EXPIRED";
  /** Double-financing block: true when a factoring request already binds this invoice. */
  alreadyFactorized: boolean;
  /** Supplier-submitted prices on the order line (EGP). */
  supplierCreditPrice: number | null;
  supplierCashPrice: number | null;
  supplierConfirmedConversion: boolean;
  invoiceAmount: number;
  /** Settings-backed buffers. Defaults to the code constants when omitted. */
  bufferSettings?: DualPriceBufferSettings;
}

/**
 * Evaluate the factoring gate and record the decision. Pure decision logic +
 * audit; no disbursement. Call this before creating a FactoringRequest or
 * releasing the 48h supplier payment.
 */
export async function evaluateFactoringGate(params: EvaluateFactoringGateParams): Promise<FactoringGateResult> {
  const buffers = params.bufferSettings ?? await getDualPriceBufferSettings();
  const price = resolveDualPrice({
    supplierCreditPrice: params.supplierCreditPrice,
    supplierCashPrice: params.supplierCashPrice,
    supplierConfirmedConversion: params.supplierConfirmedConversion,
    bufferSettings: buffers,
  });
  const decision = decideAutomation({
    supplierCreditPrice: params.supplierCreditPrice,
    supplierCashPrice: params.supplierCashPrice,
    supplierConfirmedConversion: params.supplierConfirmedConversion,
    bufferSettings: buffers,
  });

  // Composite release: price viable AND ETA AND facility AND not already factored.
  let released = decision.proceed;
  let reason = decision.reason;
  if (released && !params.etaUuid) {
    released = false;
    reason = "No ETA UUID bound — ETA clearance required before factoring.";
  }
  if (released && !params.etaAccepted) {
    released = false;
    reason = "ETA status is not ACCEPTED — e-invoice clearance required before factoring.";
  }
  if (released && params.facilityStatus !== "ACTIVE") {
    released = false;
    reason = `Credit facility status is ${params.facilityStatus} — factoring requires an ACTIVE facility.`;
  }
  if (released && params.alreadyFactorized) {
    released = false;
    reason = "Invoice is already bound to a factoring request — one ETA UUID factors once, with one funder.";
  }

  const auditEntryId = await appendAuditEntry({
    entityName: "FACTORING_REQUEST",
    entityId: params.entityId,
    actionType: released ? "FACTORING_RELEASED" : "FACTORING_BLOCKED",
    tenantId: params.tenantId,
    actorId: params.actorId,
    actorRole: params.actorRole,
    changes: {
      released,
      reason,
      scenario: price.scenario,
      automationPriceBasis: decision.priceBasis,
      automationPrice: decision.automationPrice,
      bufferRateBps: buffers.conversionBufferBps,
      minFactorBufferBps: buffers.minFactorBufferBps,
      resolvedBufferBps: price.resolvedBufferBps,
      supplierConfirmedConversion: params.supplierConfirmedConversion,
      creditPrice: price.creditPrice,
      cashPrice: price.cashPrice,
      convertedCashPrice: price.convertedCashPrice,
      etaUuid: params.etaUuid,
      etaAccepted: params.etaAccepted,
      facilityStatus: params.facilityStatus,
      alreadyFactorized: params.alreadyFactorized,
      invoiceAmount: params.invoiceAmount,
      disclaimer: LIABILITY_DISCLAIMER,
    },
  });

  return { decision, price, released, auditEntryId, disclaimer: LIABILITY_DISCLAIMER };
}

/**
 * Resolve the dual-price figures for an invoice line and persist them onto the
 * FactoringRequest row. Returns the decision result without dispatching payment.
 */
export async function persistDualPriceDecision(params: EvaluateFactoringGateParams & { factoringRequestId: string }): Promise<FactoringGateResult> {
  const result = await evaluateFactoringGate(params);

  await prisma.factoringRequest.update({
    where: { id: params.factoringRequestId, tenantId: params.tenantId },
    data: {
      resolvedCashEquivalent: result.decision.automationPrice,
      resolvedBufferBps: result.price.resolvedBufferBps,
      convertedToCash: result.price.scenario === "CREDIT_ONLY",
      bufferAmount: result.price.bufferAmount,
    },
  });

  return result;
}