/**
 * Verified Supplier Priority — unit tests.
 */
import { isVerifiedSupplier, rankProduct, byPriority, verifiedBindableCount, type ProductMeta } from "@/lib/procurement/solver/verified-priority";

test("verified active supplier is bindable", () => {
  expect(isVerifiedSupplier({ isVerified: true, status: "ACTIVE", deletedAt: null })).toBe(true);
});

test("unverified, inactive, deleted suppliers never bindable", () => {
  expect(isVerifiedSupplier({ isVerified: false, status: "ACTIVE", deletedAt: null })).toBe(false);
  expect(isVerifiedSupplier({ isVerified: true, status: "PENDING", deletedAt: null })).toBe(false);
  expect(isVerifiedSupplier({ isVerified: true, status: "ACTIVE", deletedAt: new Date() })).toBe(false);
});

test("scraped/offered sources never bindable", () => {
  const scraped: ProductMeta = { id: "p1", tenantId: "t", category: "C", sku: "S", name: "N", supplier: { id: "s", isVerified: true, status: "ACTIVE", deletedAt: null }, stockQuantity: 0, reorderPoint: 0, avgDailyUsage: null, source: "ECOMMERCE" };
  expect(rankProduct(scraped)).toBe("SCRAPED_NEVER_BINDABLE");
});

test("verified supplier ranks highest, scraped last", () => {
  const verified: ProductMeta = { id: "p1", tenantId: "t", category: "C", sku: "S1", name: "N", supplier: { id: "s1", isVerified: true, status: "ACTIVE", deletedAt: null }, stockQuantity: 0, reorderPoint: 0, avgDailyUsage: null, source: "MANUAL_OFFER" };
  const manual: ProductMeta = { id: "p2", tenantId: "t", category: "C", sku: "S2", name: "N", supplier: { id: "s2", isVerified: false, status: "PENDING", deletedAt: null }, stockQuantity: 0, reorderPoint: 0, avgDailyUsage: null, source: "MANUAL_OFFER" };
  const sorted = byPriority([manual, verified]);
  expect(sorted[0].sku).toBe("S1");
  expect(sorted[1].sku).toBe("S2");
  expect(verifiedBindableCount([verified])).toBe(1);
  expect(verifiedBindableCount([manual])).toBe(0);
});
