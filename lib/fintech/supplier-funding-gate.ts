/**
 * Supplier-level funding gate.
 *
 * The supplier is the counterparty the funder is exposed to. This gate reads
 * the SupplierFundingPosition for one (supplierId, funderId) pair and caps a
 * funding referral at the supplier's factorable value. It refuses when any
 * open order is disputed or has a fee on hold; weak-price orders are excluded
 * from the funded amount but do not block the rest.
 */

export interface SupplierGateInput {
  supplierId: string;
  funderId: string;
  tenantId: string;
  requestedAmount: number;
}

export type SupplierGateOutcome = "RELEASED" | "BLOCKED";

export interface SupplierGateResult {
  outcome: SupplierGateOutcome;
  reason: string;
  blockingCondition: string | null;
  factorableValue: number;
  requestedAmount: number;
}

interface GateTx {
  supplierFundingPosition: {
    findUnique: (args: {
      where: { supplierId_funderId: { supplierId: string; funderId: string } };
      select?: Record<string, boolean>;
    }) => Promise<{
      factorableValue?: unknown;
      heldFeeCount?: number;
      disputedOrderCount?: number;
    } | null>;
  };
}

export async function evaluateSupplierFundingGate(
  tx: GateTx,
  params: SupplierGateInput
): Promise<SupplierGateResult> {
  const pos = await tx.supplierFundingPosition.findUnique({
    where: { supplierId_funderId: { supplierId: params.supplierId, funderId: params.funderId } },
    select: { factorableValue: true, heldFeeCount: true, disputedOrderCount: true },
  });

  if (!pos) {
    return {
      outcome: "BLOCKED",
      reason: "No supplier funding position recorded. Recompute the position for this supplier before a referral.",
      blockingCondition: "POSITION_MISSING",
      factorableValue: 0,
      requestedAmount: params.requestedAmount,
    };
  }

  if ((pos.heldFeeCount ?? 0) > 0) {
    return {
      outcome: "BLOCKED",
      reason: `A fee document for this supplier is on hold (${pos.heldFeeCount}). The funder is not exposed while any fee is held.`,
      blockingCondition: "HELD_FEE",
      factorableValue: Number(pos.factorableValue),
      requestedAmount: params.requestedAmount,
    };
  }

  if ((pos.disputedOrderCount ?? 0) > 0) {
    return {
      outcome: "BLOCKED",
      reason: `An open order for this supplier is disputed (${pos.disputedOrderCount}). The funder is not exposed while a dispute stands.`,
      blockingCondition: "DISPUTED_ORDER",
      factorableValue: Number(pos.factorableValue),
      requestedAmount: params.requestedAmount,
    };
  }

  const factorable = Number(pos.factorableValue);
  if (params.requestedAmount > factorable) {
    return {
      outcome: "BLOCKED",
      reason: `Requested amount ${params.requestedAmount} exceeds the supplier's factorable value ${factorable}. Weak-price orders are excluded from the funded amount, not blocking.`,
      blockingCondition: "FACTORABLE_VALUE_EXCEEDED",
      factorableValue: factorable,
      requestedAmount: params.requestedAmount,
    };
  }

  return {
    outcome: "RELEASED",
    reason: "Supplier gate released.",
    blockingCondition: null,
    factorableValue: factorable,
    requestedAmount: params.requestedAmount,
  };
}
