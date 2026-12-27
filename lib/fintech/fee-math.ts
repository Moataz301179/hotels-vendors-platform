/**
 * Pure platform-fee mathematics — no server-only imports.
 *
 * This module is safe to import from client components. All money is handled as
 * integer cents and all rates as integer basis points, so every result is exact
 * and reproducible. No binary floating-point rounding is used for payable figures.
 *
 * The owner-authorized supplier platform fee is 2.0% of the merchandise
 * subtotal, stepping to 1.75% above EGP 500,000/month and 1.5% above
 * EGP 1,500,000/month. It is carried by the supplier, never added to the hotel
 * total. The hotel pays HV no transaction fee.
 *
 * Owner authorization: 2026-12-27, recorded in docs/STRATEGY-2026-12.md.
 * No payment-guarantee reserve or factoring fee is charged here — a 1% reserve
 * consumes 98% of contribution and sits outside the FRA licence (no cash custody).
 *
 * ⚠️  HotelsVendors does NOT hold cash. Calculating a fee is never an approval.
 */

import type { HotelTier } from "@prisma/client";

export type { HotelTier };

export type FeeType = "TRANSACTION" | "FACTORING_REFERRAL" | "DOCUMENT_PROCESSING";

export interface FeeCalculationResult {
  feeType: FeeType;
  amount: number;
  rate: number;
  baseAmount: number;
  breakdown: string;
  currency: string;
  /** Rates not confirmed by an approved commercial term are labelled hypothetical. */
  basis: "owner-authorized" | "hypothetical";
}

export interface FeeBreakdown {
  transactionFee: FeeCalculationResult;
  factoringReferralFee: FeeCalculationResult;
  documentProcessingFee: FeeCalculationResult;
  /** Authorized supplier-paid transaction fee — the only payable component. */
  claimedRateTotal: number;
  /** Sum of components with no approval evidence at all. Never a payable figure. */
  hypotheticalTotal: number;
  /** claimedRateTotal + hypotheticalTotal. Only claimedRateTotal is chargeable. */
  illustrativeTotal: number;
  /** Owner authorization is evidenced in docs/STRATEGY-2026-12.md (2026-12-27). */
  chargeable: boolean;
  /** The supplier carries the fee; the hotel total is never increased. */
  payer: "supplier";
  /** Hotels pay no transaction fee. */
  hotelFee: 0;
}

export class FeeInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeeInputError";
  }
}

// ─────────────────────────────────────────
// RATE TABLE (basis points, integer)
// ─────────────────────────────────────────

export const OWNER_AUTHORIZATION_REFERENCE = "owner-2026-12-27:supplier-2pct-chargeable";

/** Supplier-paid rate steps on monthly supplier GMV, not on hotel tier. */
export const SUPPLIER_FEE_TIERS_BPS = {
  BASE: 200,
  ABOVE_500K: 175,
  ABOVE_1_5M: 150,
} as const;
export const SUPPLIER_FEE_THRESHOLDS_EGP = {
  ABOVE_500K: 500_000,
  ABOVE_1_5M: 1_500_000,
} as const;

export function supplierFeeBps(monthlyGmvEgp = 0): number {
  if (!Number.isFinite(monthlyGmvEgp) || monthlyGmvEgp < 0) {
    throw new FeeInputError("Monthly GMV must be a non-negative finite number.");
  }
  if (monthlyGmvEgp > SUPPLIER_FEE_THRESHOLDS_EGP.ABOVE_1_5M) return SUPPLIER_FEE_TIERS_BPS.ABOVE_1_5M;
  if (monthlyGmvEgp > SUPPLIER_FEE_THRESHOLDS_EGP.ABOVE_500K) return SUPPLIER_FEE_TIERS_BPS.ABOVE_500K;
  return SUPPLIER_FEE_TIERS_BPS.BASE;
}

const TRANSACTION_RATES_BPS: Partial<Record<HotelTier, number>> = {
  CORE: SUPPLIER_FEE_TIERS_BPS.BASE,
  PREMIER: SUPPLIER_FEE_TIERS_BPS.BASE,
  COASTAL: SUPPLIER_FEE_TIERS_BPS.BASE,
};

const FACTORING_REFERRAL_BPS = 0;
const DOCUMENT_PROCESSING_FEE_CENTS = BigInt(0);
const BPS_DENOMINATOR = BigInt(10_000);
const CENTS_DENOMINATOR = BigInt(100);
const MAX_INVOICE_CENTS = BigInt("100000000000"); // EGP 1,000,000,000 ceiling

export const FEE_RATE_TABLE = {
  transactionBps: TRANSACTION_RATES_BPS,
  monthlyVolumeTiersBps: SUPPLIER_FEE_TIERS_BPS,
  factoringReferralBps: FACTORING_REFERRAL_BPS,
  documentProcessingCents: DOCUMENT_PROCESSING_FEE_CENTS,
  hotelFeeBps: 0,
  guaranteeReserveBps: 0,
} as const;

// ─────────────────────────────────────────
// DECIMAL-SAFE PRIMITIVES
// ─────────────────────────────────────────

/** Convert a decimal EGP amount to integer cents. Rejects non-finite/negative values. */
export function toCents(amount: number): bigint {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new FeeInputError("Invoice total must be a finite number.");
  }
  if (amount < 0) throw new FeeInputError("Invoice total cannot be negative.");
  const cents = BigInt(Math.round(amount * 100));
  if (cents > MAX_INVOICE_CENTS) {
    throw new FeeInputError("Invoice total exceeds the supported ceiling.");
  }
  return cents;
}

/** Convert integer cents back to a 2-decimal EGP number. */
export function fromCents(cents: bigint): number {
  return Number(cents) / Number(CENTS_DENOMINATOR);
}

/** Multiply integer cents by a basis-point rate using exact integer arithmetic. */
function applyBps(cents: bigint, bps: number): bigint {
  if (!Number.isInteger(bps) || bps < 0) {
    throw new FeeInputError("Rate must be a non-negative integer basis-point value.");
  }
  return (cents * BigInt(bps)) / BPS_DENOMINATOR;
}

function formatEgp(cents: bigint): string {
  return fromCents(cents).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function bpsToPercent(bps: number): string {
  return `${(bps / 100).toFixed(2).replace(/\.00$/, "")}%`;
}

export function transactionRateBps(tier: HotelTier, monthlyGmvEgp = 0): number {
  if (TRANSACTION_RATES_BPS[tier] === undefined) {
    throw new FeeInputError("No rate is configured here. Rates come from the authorized supplier fee table.");
  }
  return supplierFeeBps(monthlyGmvEgp);
}

// ─────────────────────────────────────────
// CORE CALCULATOR
// ─────────────────────────────────────────

/**
 * Calculate a single platform fee.
 *
 * @param invoiceTotal — invoice gross amount in EGP (finite, non-negative)
 * @param hotelTier — CORE | PREMIER | COASTAL
 * @param feeType — fee to calculate
 * @param monthlyGmvEgp — supplier's monthly GMV, which sets the stepped rate
 */
export function calculatePlatformFee(
  invoiceTotal: number,
  hotelTier: HotelTier,
  feeType: FeeType,
  monthlyGmvEgp = 0
): FeeCalculationResult {
  const cents = toCents(invoiceTotal);
  const currency = "EGP";

  switch (feeType) {
    case "TRANSACTION": {
      const bps = transactionRateBps(hotelTier, monthlyGmvEgp);
      const feeCents = applyBps(cents, bps);
      return {
        feeType,
        amount: fromCents(feeCents),
        rate: bps / 10_000,
        baseAmount: fromCents(cents),
        breakdown: `Supplier transaction fee: ${bpsToPercent(bps)} of EGP ${formatEgp(cents)} = EGP ${formatEgp(feeCents)} (hotel pays 0)`,
        currency,
        basis: "owner-authorized",
      };
    }

    case "FACTORING_REFERRAL": {
      const feeCents = applyBps(cents, FACTORING_REFERRAL_BPS);
      return {
        feeType,
        amount: fromCents(feeCents),
        rate: FACTORING_REFERRAL_BPS / 10_000,
        baseAmount: fromCents(cents),
        breakdown: `Factoring referral (hypothetical rate): ${bpsToPercent(FACTORING_REFERRAL_BPS)} of EGP ${formatEgp(cents)} = EGP ${formatEgp(feeCents)}`,
        currency,
        basis: "hypothetical",
      };
    }

    case "DOCUMENT_PROCESSING": {
      const feeCents = DOCUMENT_PROCESSING_FEE_CENTS;
      return {
        feeType,
        amount: fromCents(feeCents),
        rate: 0,
        baseAmount: fromCents(cents),
        breakdown: `Document processing (hypothetical flat fee): EGP ${formatEgp(feeCents)} × 1 document = EGP ${formatEgp(feeCents)}`,
        currency,
        basis: "hypothetical",
      };
    }
  }
}

/**
 * Calculate all platform fees for an invoice.
 */
export function calculateFullFeeBreakdown(
  invoiceTotal: number,
  hotelTier: HotelTier,
  documentCount = 1,
  monthlyGmvEgp = 0
): FeeBreakdown {
  if (!Number.isInteger(documentCount) || documentCount < 0) {
    throw new FeeInputError("Document count must be a non-negative integer.");
  }

  const transactionFee = calculatePlatformFee(invoiceTotal, hotelTier, "TRANSACTION", monthlyGmvEgp);
  const factoringReferralFee = calculatePlatformFee(invoiceTotal, hotelTier, "FACTORING_REFERRAL", monthlyGmvEgp);

  const cents = toCents(invoiceTotal);
  const docCents = DOCUMENT_PROCESSING_FEE_CENTS * BigInt(documentCount);
  const documentProcessingFee: FeeCalculationResult = {
    feeType: "DOCUMENT_PROCESSING",
    amount: fromCents(docCents),
    rate: 0,
    baseAmount: fromCents(cents),
    breakdown: `Document processing (hypothetical flat fee): EGP ${formatEgp(DOCUMENT_PROCESSING_FEE_CENTS)} × ${documentCount} document(s) = EGP ${formatEgp(docCents)}`,
    currency: "EGP",
    basis: "hypothetical",
  };

  const approvedCents = toCents(transactionFee.amount);
  const hypotheticalCents = toCents(factoringReferralFee.amount) + docCents;

  return {
    transactionFee,
    factoringReferralFee,
    documentProcessingFee,
    claimedRateTotal: fromCents(approvedCents),
    hypotheticalTotal: fromCents(hypotheticalCents),
    illustrativeTotal: fromCents(approvedCents + hypotheticalCents),
    chargeable: true,
    payer: "supplier",
    hotelFee: 0,
  };
}

export { CENTS_DENOMINATOR };
