/**
 * Platform Fee Calculator — server write path.
 *
 * All arithmetic lives in `lib/fintech/fee-math.ts` (pure, client-safe).
 * This module only persists a calculated fee and is permission-gated:
 * calculating a fee is never an approval, and no mutation happens without
 * the caller already holding `invoice:update`.
 *
 * ⚠️  Platform fee is deducted BEFORE factoring partner fee (G10: Hub-Revenue Priority).
 * ⚠️  HotelsVendors does NOT hold cash. Fees are invoiced separately.
 */

import {
  OWNER_AUTHORIZATION_REFERENCE,
  calculateFullFeeBreakdown,
  calculatePlatformFee,
  fromCents,
  transactionRateBps,
  type FeeBreakdown,
  type HotelTier,
} from "./fee-math";

export * from "./fee-math";

export interface ApplyFeesArgs {
  invoiceId: string;
  hotelTier: HotelTier;
  documentCount?: number;
  /** Tenant that must own the invoice; a mismatch is refused before any write. */
  tenantId: string;
  /**
   * Reference to traceable owner authorization for the applied rate.
   * Without the recorded reference the write is REFUSED — a fee is never posted
   * on an inferred or internal summary label.
   */
  authorizationEvidence?: string;
  /** Supplier's monthly GMV, which selects the stepped rate. */
  monthlyGmvEgp?: number;
  /** Caller must already hold this permission; enforced before any write. */
  requirePermission: (permission: string) => Promise<void> | void;
}

export class FeeApplicationBlockedError extends Error {
  constructor() {
    super("Fee application is blocked: no traceable owner authorization for the rate.");
    this.name = "FeeApplicationBlockedError";
  }
}

/**
 * Calculate and persist platform fees for an invoice, idempotently.
 *
 * Guards, in order: permission, then record ownership/tenant. A generic
 * `invoice:update` check alone is not sufficient — the invoice must belong to
 * the caller's tenant or no mutation occurs.
 */
export async function applyPlatformFees(args: ApplyFeesArgs): Promise<
  FeeBreakdown & { alreadyApplied: boolean }
> {
  const { invoiceId, hotelTier, documentCount = 1, tenantId, authorizationEvidence, monthlyGmvEgp = 0, requirePermission } = args;

  // Permission is enforced before the tenant-scoped lookup.
  await requirePermission("invoice:update");

  // No live fee may be posted without the recorded owner authorization reference.
  if (authorizationEvidence !== OWNER_AUTHORIZATION_REFERENCE) {
    throw new FeeApplicationBlockedError();
  }

  const { prisma } = await import("@/lib/prisma");

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, tenantId, deletedAt: null },
    select: { orderId: true, supplierId: true, subtotal: true, total: true },
  });

  if (!invoice) throw new Error(`Invoice ${invoiceId} not found in tenant ${tenantId}`);

  const feeBase = Number(invoice.subtotal ?? invoice.total ?? 0);

  // The fee lives on its own supplier document, never on the goods invoice.
  const existingFee = await prisma.supplierFeeInvoice.findFirst({
    where: { orderId: invoice.orderId, deletedAt: null },
    select: { feeAmount: true, appliedRate: true, feeBase: true },
  });

  if (existingFee) {
    const applied = Number(existingFee.feeAmount);
    return {
      transactionFee: {
        feeType: "TRANSACTION",
        amount: applied,
        rate: Number(existingFee.appliedRate) / 100,
        baseAmount: Number(existingFee.feeBase),
        breakdown: `Already applied: EGP ${applied.toLocaleString()}`,
        currency: "EGP",
        basis: "owner-authorized",
      },
      factoringReferralFee: calculatePlatformFee(feeBase, hotelTier, "FACTORING_REFERRAL", monthlyGmvEgp),
      documentProcessingFee: {
        feeType: "DOCUMENT_PROCESSING",
        amount: fromCents(BigInt(500) * BigInt(documentCount)),
        rate: 0,
        baseAmount: feeBase,
        breakdown: `Document processing (hypothetical flat fee): EGP 5.00 × ${documentCount}`,
        currency: "EGP",
        basis: "hypothetical",
      },
      claimedRateTotal: applied,
      hypotheticalTotal: fromCents(BigInt(500) * BigInt(documentCount)) + calculatePlatformFee(feeBase, hotelTier, "FACTORING_REFERRAL", monthlyGmvEgp).amount,
      illustrativeTotal: applied,
      chargeable: true,
      payer: "supplier",
      hotelFee: 0,
      alreadyApplied: true,
    };
  }

  const breakdown = calculateFullFeeBreakdown(feeBase, hotelTier, documentCount, monthlyGmvEgp);
  const appliedRatePercent = Math.round((transactionRateBps(hotelTier, monthlyGmvEgp) / 100) * 100) / 100;

  await prisma.supplierFeeInvoice.create({
    data: {
      feeNumber: `HVF-${crypto.randomUUID().slice(0, 12).toUpperCase()}`,
      orderId: invoice.orderId,
      supplierId: invoice.supplierId,
      tenantId,
      feeBase,
      appliedRate: appliedRatePercent,
      feeAmount: breakdown.claimedRateTotal,
    },
  });

  return { ...breakdown, alreadyApplied: false };
}
