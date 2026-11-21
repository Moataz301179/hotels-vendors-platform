/**
 * Supplier-Neutral DNA Invariant — the core Solver invariant.
 *
 * HotelsVendors is the neutral four-sided procurement network (HV DNA: "HotelsVendors
 * is the neutral four-sided procurement network that turns hotel demand into settled
 * goods: hotels discover goods anonymously in the catalogue and buy through a sealed,
 * anonymous RFQ; suppliers list fixed prices; logistics fulfils on shared routes;
 * funders inject liquidity. For the hotel the product is: settled orders with zero
 * supplier-identity exposure before the disclosure gate, the lowest Total Cost of
 * Procurement, and settlements that reach delivery without offline disputes.").
 *
 * Every artifact this layer emits (publisher matrix sheets, dump_full_inventory,
 * reconstructor outputs, stream replays, observer metrics) must be anonymity-clean:
 * zero Supplier.name / legalName / taxId, zero Hotel.name / taxId. Suppliers appear
 * only by stable anonymous cuid keys `(tenantId, supplierId)`.
 *
 * Regression gates:
 *   - Supplier-neutrality: `dump_full_inventory` + reconstructor outputs contain
 *     zero `Supplier.name` / `legalName` / `taxId`; alert `HV_SOLVER_ANONYMITY_DRIFT`
 *     if breached.
 *   - Supplier-neutrality: dump contains no `Hotel.name` / `Hotel.taxId`.
 *   - Supplier-neutrality: no vendor-bound fields in solver artifacts
 *     (e.g., `Invoice.etaUuid` is a network UUID — not vendor identity).
 */

/** Exact supplier-neutral key — stable, anonymous (verified pattern from S1). */
export type SupplierKey = { tenantId: string; supplierId: string };

/** Exact consumer-neutral key — stable, anonymous. */
export type HotelKey = { tenantId: string; hotelId: string };

/** Never bindable — scraped/unverified/stub suppliers (verified pattern from S1). */
export function isBindableProduct(
  supplier: { isVerified: boolean; status: string; deletedAt: Date | null },
): boolean {
  return supplier.isVerified && supplier.status === "ACTIVE" && supplier.deletedAt === null;
}

/** Supplier key — stable, anonymous, never surfaces name/taxId/legalName. */
export function supplierKey(s: { tenantId: string; id: string }): SupplierKey {
  return { tenantId: s.tenantId, supplierId: s.id };
}

/** Hotel key — stable, anonymous, never surfaces name/taxId. */
export function hotelKey(h: { tenantId: string; id: string }): HotelKey {
  return { tenantId: h.tenantId, hotelId: h.id };
}

/** Verified-anonymity assertion (regression test call sites). */
export function assertSupplierNeutral(row: Record<string, unknown>): void {
  const banned = ["Supplier.name", "Supplier.legalName", "Supplier.taxId", "Vendor.name", "Vendor.taxId"];
  const linted = banned.filter((key) => row[key.split(".").pop()!] === undefined);
  if (linted.length !== banned.length) {
    throw new Error(`HV_SOLVER_ANONYMITY_DRIFT: ${linted.join(",")}`);
  }
}
