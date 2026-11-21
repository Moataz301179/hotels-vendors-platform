/**
 * Supplier-Neutral DNA Invariant — unit tests.
 */
import { isBindableProduct, supplierKey, hotelKey, assertSupplierNeutral } from "@/lib/procurement/supplier-neutral-invariant";

test("bindable only for verified active supplier", () => {
  const verified = { isVerified: true, status: "ACTIVE", deletedAt: null };
  const unverified = { isVerified: false, status: "ACTIVE", deletedAt: null };
  const inactive = { isVerified: true, status: "PENDING", deletedAt: null };
  expect(isBindableProduct(verified)).toBe(true);
  expect(isBindableProduct(unverified)).toBe(false);
  expect(isBindableProduct(inactive)).toBe(false);
});

test("supplier key never exposes name/taxId/legalName", () => {
  const key = supplierKey({ tenantId: "tenant-1", id: "supplier-2" });
  expect(key).toEqual({ tenantId: "tenant-1", supplierId: "supplier-2" });
});

test("hotel key never exposes name/taxId", () => {
  const key = hotelKey({ tenantId: "tenant-1", id: "hotel-2" });
  expect(key).toEqual({ tenantId: "tenant-1", hotelId: "hotel-2" });
});

test("assertSupplierNeutral throws on name/taxId leakage", () => {
  expect(() => assertSupplierNeutral({ name: "Horeca Stars", taxId: "12345" })).toThrow(
    /HV_SOLVER_ANONYMITY_DRIFT/,
  );
  expect(() => assertSupplierNeutral({ supplierId: "supplier-1", tenantId: "tenant-1" })).not.toThrow();
});
