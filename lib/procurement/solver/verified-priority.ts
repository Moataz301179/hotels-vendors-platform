/**
 * Verified Supplier Priority — Solver Layer core.
 *
 * Solver never matches against unverified/scraped offers (verified S1: scraped offers
 * are never bindable). Priority: verified supplier record by tenant+category+SKU
 * (pattern from verified `app/api/v2/rfq/match/route.ts:64`), then manual offer,
 * never scraped.
 */

export type SupplierVerification = {
  isVerified: boolean;
  status: "ACTIVE" | "PENDING" | "SUSPENDED" | string;
  deletedAt: Date | null;
};

export type ProductMeta = {
  id: string;
  tenantId: string;
  category: string;
  sku: string;
  name: string;
  supplier: { id: string; isVerified: boolean; status: string; deletedAt: Date | null };
  stockQuantity: number;
  reorderPoint: number;
  avgDailyUsage: number | null;
  source: string;
};

/** Priority rank for solver matches: 0 = bindable verified supplier (highest). */
export type SupplierMatchRank = "VERIFIED" | "MANUAL_OFFER" | "SCRAPED_NEVER_BINDABLE";

export function isVerifiedSupplier(s: SupplierVerification): boolean {
  return s.isVerified && s.status === "ACTIVE" && s.deletedAt === null;
}

export function rankProduct(p: ProductMeta): SupplierMatchRank {
  // S1: scraped/DRAFT offers are never bindable, even if a supplier stub is
  // flagged verified. Source provenance is checked before supplier state.
  if (p.source === "SCRAPER_MIGRATION" || p.source === "ECOMMERCE" || p.source === "DROPSHIP" || p.source === "FIXTURE") {
    return "SCRAPED_NEVER_BINDABLE";
  }
  if (isVerifiedSupplier(p.supplier)) return "VERIFIED";
  return "MANUAL_OFFER";
}

/** Sort by rank — VERIFIED first. */
export function byPriority(products: ProductMeta[]): ProductMeta[] {
  const rank = (p: ProductMeta) =>
    rankProduct(p) === "VERIFIED" ? 0 : rankProduct(p) === "MANUAL_OFFER" ? 1 : 2;
  return [...products].sort((a, b) => rank(a) - rank(b));
}

/** Verify every product passed to solver: verified suppliers bindable, scraped never. */
export function verifiedBindableCount(products: ProductMeta[]): number {
  return products.filter((p) => rankProduct(p) === "VERIFIED").length;
}
