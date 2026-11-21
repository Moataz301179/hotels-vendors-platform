/**
 * Inventory + Cashflow — Grid Auction (Part A).
 *
 * Hotel department → supplier-product matrix. Round 1 = for each hotel i, choose
 * the supplier s that maximizes the auction score: `(c_s + q_s·h_i − p_{s,i}, k_s)`.
 *
 * Every symbol formally defined (§1.1):
 *   - c_s: supplier's base cost for the product row.
 *   - q_s: supplier's per-unit quantity offered.
 *   - h_i: hotel's demand for the product (scalar per hotel per product).
 *   - p_{s,i}: tenant historical unit price for the row, if any (drives the penalty).
 *   - k_s: supplier rank/weight (tie-breaker).
 *
 * Per-cost-class objective (§A.2.4): `Σ_c W_c · Σ_{rows∈c} allocated·unitPrice_row`.
 * Supplier-job-queue (§A.2.5): top-3 RFQs by expected uplift, round-choice policy.
 */
import type { SupplierKey } from "@/lib/procurement/supplier-neutral-invariant";

export type AuctionHotel = { hotelId: string; h: number };
export type AuctionSupplier = {
  supplierId: string;
  c: number;
  q: number;
  k: number;
  historicalPrice: number | null;
  classWeight: number;
};
export type AuctionPenalty = { p: number | null };

export type AuctionResult = {
  round1: Array<{ hotelId: string; supplierId: string; score: number }>;
  allocations: Array<{ supplierId: string; hotelId: string; q: number }>;
  rfqQueue: Array<{ supplierId: string; expectedUplift: number }>;
};

function auctionScore(hotel: AuctionHotel, supplier: AuctionSupplier, penalty: AuctionPenalty): number {
  const p = penalty.p ?? supplier.historicalPrice ?? 0;
  const primary = supplier.c + supplier.q * hotel.h - p;
  return primary * 1e9 + supplier.k * 1e6;
}

/** Round 1: for each hotel i, choose the supplier maximizing the auction score. */
export function auctionRound1(
  hotels: AuctionHotel[],
  suppliers: AuctionSupplier[],
  penalties: Array<AuctionPenalty> = [],
): AuctionResult["round1"] {
  return hotels.map((hotel) => {
    let best: { supplierId: string; score: number } | null = null;
    for (let idx = 0; idx < suppliers.length; idx++) {
      const s = suppliers[idx];
      const pen = penalties[idx] ?? { p: null };
      const score = auctionScore(hotel, s, pen);
      if (!best || score > best.score) best = { supplierId: s.supplierId, score };
    }
    return { hotelId: hotel.hotelId, supplierId: best?.supplierId ?? "", score: best?.score ?? -Infinity };
  });
}

/**
 * Supplier-job-queue (§A.2.5): top-3 RFQs by expected uplift, round-choice policy.
 * Input: per-supplier expected uplift — `Σ over products of (priceBefore − priceAfter) × capacityCommitment`.
 */
export function rfqQueue(suppliers: Array<{ supplierId: string; expectedUplift: number }>, topN = 3): AuctionResult["rfqQueue"] {
  return [...suppliers].sort((a, b) => b.expectedUplift - a.expectedUplift).slice(0, topN);
}

export {};
