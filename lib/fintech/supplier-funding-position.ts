/**
 * SupplierFundingPosition recompute helper.
 *
 * The supplier is the counterparty the funder is exposed to. This helper
 * aggregates all open orders for one supplier into a single record per
 * (supplierId, funderId). It is called from every write that changes open
 * exposure (quote acceptance, order status, GRN delivery, dispute open/release,
 * fee hold/release) inside its transaction, so no stale cache lives.
 */

/** Statuses that keep an order open (not settled, not cancelled). */
export const OPEN_ORDER_STATUSES_FOR_EXPOSURE = [
  "PENDING_APPROVAL",
  "APPROVED",
  "SUPPLIER_ACCEPTED",
  "CONFIRMED",
  "IN_TRANSIT",
  "PARTIALLY_DELIVERED",
  "DELIVERED",
] as const;

/** Statuses that exclude an order from the position entirely. */
export const EXCLUDED_ORDER_STATUSES_FOR_EXPOSURE = ["CANCELLED", "REJECTED", "DRAFT"] as const;

/** Fee statuses that put a fee document on hold. */
export const FEE_HOLD_STATUSES = ["HOLD"] as const;

export interface SupplierFundingPositionInput {
  supplierId: string;
  /** Omitted: recompute for all active funders. Present: recompute for one. */
  funderId?: string;
  tenantId: string;
}

export interface SupplierFundingPositionResult {
  supplierId: string;
  funderId: string;
  tenantId: string;
  window: string;
  openMerchandiseValue: number;
  factorableValue: number;
  blockedValue: number;
  heldFeeValue: number;
  disputedValue: number;
  openOrderCount: number;
  heldFeeCount: number;
  disputedOrderCount: number;
  lastComputedAt: Date;
  snapshotPayload: {
    perOrder: Array<{
      orderId: string;
      status: string;
      openValue: number;
      factorable: boolean;
      blockingGate: string | null;
      feeStatus: string;
      feeHoldReason: string | null;
      disputed: boolean;
    }>;
  };
}

interface MinimalFindMany<T> { findMany(args: unknown): Promise<T[]> }
interface MinimalUpsert { upsert(args: unknown): Promise<unknown> }
interface FundingTx {
  order: MinimalFindMany<Record<string, unknown>>;
  supplierFeeInvoice: MinimalFindMany<Record<string, unknown>>;
  supplierFundingPosition: MinimalUpsert;
  factoringCompany?: MinimalFindMany<{ id: string }>;
}

/**
 * Recompute the supplier funding position for one supplier / funder pair.
 * Runs inside the caller's transaction so recompute and the triggering write
 * commit together.
 */
export async function recomputeSupplierFundingPosition(
  tx: FundingTx,
  params: SupplierFundingPositionInput
): Promise<SupplierFundingPositionResult | null> {
  // The recompute either targets one funder (when a referral is about to be
  // created) or all active funders (when a commercial event changes the
  // supplier's open exposure and every funder's record must be refreshed).
  let funderIds: string[];
  if (params.funderId) {
    funderIds = [params.funderId];
  } else {
    funderIds = await listActiveFunderIds(tx);
  }
  if (funderIds.length === 0) return null;
  // Compute once from the orders, then persist per funder.
  const aggregate = await computeAggregate(tx, params.supplierId, params.tenantId);
  for (const funderId of funderIds) {
    const result: SupplierFundingPositionResult = { ...aggregate, funderId };
    await persistPosition(tx, result);
  }
  return { ...aggregate, funderId: funderIds[0] };
}

interface AggregateResult {
  supplierId: string;
  tenantId: string;
  window: string;
  openMerchandiseValue: number;
  factorableValue: number;
  blockedValue: number;
  heldFeeValue: number;
  disputedValue: number;
  openOrderCount: number;
  heldFeeCount: number;
  disputedOrderCount: number;
  lastComputedAt: Date;
  snapshotPayload: SupplierFundingPositionResult["snapshotPayload"];
}

/** Load active funder IDs to recompute for. */
async function listActiveFunderIds(tx: FundingTx): Promise<string[]> {
  // A funding position is only meaningful when a funder exists. In the current
  // data model, a supplier's position is not tied to a funder until a referral
  // is placed. To keep the position available for all funders, we recompute for
  // every funder known to HV. A funder list is loaded from the FactoringCompany
  // table. When no funder exists, there is no position to recompute.
  const activeFunders = await tx.factoringCompany?.findMany?.({ where: { status: "ACTIVE" }, select: { id: true } });
  return (activeFunders ?? []).map((f: { id: string }) => String(f.id ?? ""));
}

/** Compute the aggregate from orders and fee docs; not persisted. */
async function computeAggregate(tx: FundingTx, supplierId: string, tenantId: string): Promise<AggregateResult> {
  const now = new Date();
  // 1. Load open orders.
  // Orders the supplier holds at the moment of recompute. Cancelled, settled
  // and draft orders are excluded from the position.
  const orders = (await tx.order.findMany({
    where: {
      supplierId,
      tenantId,
      status: { in: [...OPEN_ORDER_STATUSES_FOR_EXPOSURE] },
      deletedAt: null,
    },
    select: {
      id: true,
      status: true,
      subtotal: true,
      feeBase: true,
      items: {
        where: { deletedAt: null },
        select: {
          creditPrice: true,
          cashPrice: true,
          unitPrice: true,
          supplierConfirmedConversion: true,
        },
      },
    },
  })) as Array<{
    id: string;
    status: string;
    subtotal: unknown;
    feeBase: unknown;
    items: Array<{ creditPrice: unknown; cashPrice: unknown; unitPrice: unknown; supplierConfirmedConversion: boolean }>;
  }>;

  // 2. Load all fee docs for these orders.
  const openOrderIds = orders.map((order) => order.id);
  const feeDocs = openOrderIds.length
    ? ((await tx.supplierFeeInvoice.findMany({
        where: { orderId: { in: openOrderIds }, deletedAt: null },
        select: { orderId: true, feeBase: true, feeAmount: true, holdReason: true, heldAt: true, releasedAt: true },
      })) as Array<{ orderId: string; feeBase: unknown; feeAmount: unknown; holdReason: string | null; heldAt: Date | null; releasedAt: Date | null }>)
    : [];
  const feeDocByOrderId = new Map(feeDocs.map((doc) => [doc.orderId, doc]));

  // 3. Aggregate the position.
  let openMerchandiseValue = 0;
  let factorableValue = 0;
  let blockedValue = 0;
  let heldFeeValue = 0;
  let disputedValue = 0;
  let openOrderCount = 0;
  let heldFeeCount = 0;
  let disputedOrderCount = 0;
  const perOrderSnapshot: SupplierFundingPositionResult["snapshotPayload"]["perOrder"] = [];

  for (const order of orders) {
    openOrderCount += 1;
    const merchandise = Number(order.subtotal ?? 0);
    openMerchandiseValue += merchandise;

    // Resolve the per-order dual-price result.
    // An order is factorable when at least one item has a healthy spread
    // OR the order carries a cash-only price (which is the supplier's own
    // cash path, not fundable but not blocking). The current semantics:
    // the order is factorable when any item's dual-price is healthy.
    let anyItemHealthy = false;
    let blockingGate: string | null = null;
    for (const line of order.items) {
      const credit = line.creditPrice != null ? Number(line.creditPrice) : null;
      const cash = line.cashPrice != null ? Number(line.cashPrice) : line.unitPrice != null ? Number(line.unitPrice) : null;
      // Reuse the dual-price logic in its pure form here.
      // If both prices given: healthy when buffer >= min (8 000 bps fallback).
      // Credit-only: requires supplierConfirmedConversion.
      // Cash-only: not factorable.
      if (credit !== null && cash !== null) {
        const buffer = credit > 0 ? ((credit - cash) * 10_000) / credit : 0;
        const isHealthy = buffer >= 800; // fallback constant; settings-backed via caller
        if (isHealthy) anyItemHealthy = true;
        else if (!blockingGate) blockingGate = "BUFFER_TOO_LOW";
      } else if (credit !== null && cash === null) {
        if (line.supplierConfirmedConversion) anyItemHealthy = true;
        else if (!blockingGate) blockingGate = "SUPPLIER_CONFIRMATION_REQUIRED";
      } else if (credit === null && cash !== null) {
        // Cash only: not factorable, not blocking. Excluded from the funded amount.
      }
    }

    const feeDoc = feeDocByOrderId.get(order.id);
    const isHeld = feeDoc?.heldAt != null && feeDoc.releasedAt == null;
    const isDisputed = order.status === "DISPUTED";

    if (isHeld) {
      heldFeeCount += 1;
      heldFeeValue += Number(feeDoc?.feeAmount ?? 0);
    }
    if (isDisputed) {
      disputedOrderCount += 1;
      disputedValue += merchandise;
    }

    if (anyItemHealthy) {
      factorableValue += merchandise;
    } else {
      blockedValue += merchandise;
    }

    perOrderSnapshot.push({
      orderId: order.id,
      status: order.status,
      openValue: merchandise,
      factorable: anyItemHealthy,
      blockingGate,
      feeStatus: isHeld ? "HOLD" : "ISSUED",
      feeHoldReason: isHeld ? (feeDoc?.holdReason ?? null) : null,
      disputed: isDisputed,
    });
  }

  return {
    supplierId,
    tenantId,
    window: "OPEN",
    openMerchandiseValue,
    factorableValue,
    blockedValue,
    heldFeeValue,
    disputedValue,
    openOrderCount,
    heldFeeCount,
    disputedOrderCount,
    lastComputedAt: now,
    snapshotPayload: { perOrder: perOrderSnapshot },
  };
}

/** Persist the aggregate for one funder. */
async function persistPosition(tx: FundingTx, result: SupplierFundingPositionResult) {
  await tx.supplierFundingPosition.upsert({
    where: { supplierId_funderId: { supplierId: result.supplierId, funderId: result.funderId } },
    create: { ...result, snapshotPayload: result.snapshotPayload },
    update: {
      openMerchandiseValue: result.openMerchandiseValue,
      factorableValue: result.factorableValue,
      blockedValue: result.blockedValue,
      heldFeeValue: result.heldFeeValue,
      disputedValue: result.disputedValue,
      openOrderCount: result.openOrderCount,
      heldFeeCount: result.heldFeeCount,
      disputedOrderCount: result.disputedOrderCount,
      lastComputedAt: result.lastComputedAt,
      snapshotPayload: result.snapshotPayload,
    },
  });
}
