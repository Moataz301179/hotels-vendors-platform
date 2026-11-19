/**
 * Item match: barcode → PO line → match or fail.
 * Supplier declares barcode + size + batch + expiry at packing.
 * Match vs PO → if fail, dispatch BLOCKED.
 */

import { resolveBarcode, rejectIfHotel } from "./barcode-map";
import type { POLineItem, SupplierPackingLine } from "./types";

export interface MatchResult {
  matched: boolean;
  reason: string;
  poLine: POLineItem | null;
  barcode: string;
  supplierId: string;
}

/**
 * Match a supplier's packing line against the PO.
 * Returns MATCHED if all conditions pass, else the failure reason.
 */
export function matchItem(packing: SupplierPackingLine, poItems: POLineItem[]): MatchResult {
  const { supplierId, barcode } = packing;

  // Hotel barcode is never valid for a supplier.
  const hotelReject = rejectIfHotel(barcode);
  if (hotelReject) {
    return { matched: false, reason: hotelReject, poLine: null, barcode, supplierId };
  }

  const resolved = resolveBarcode(supplierId, barcode);
  const poLine = poItems.find((item) => item.sku === resolved.sku);
  if (!poLine) {
    return { matched: false, reason: "SKU_NOT_IN_PO", poLine: null, barcode, supplierId };
  }

  // Size check
  if (packing.size && poLine.size && packing.size !== poLine.size) {
    return { matched: false, reason: "SIZE_MISMATCH", poLine, barcode, supplierId };
  }

  // Batch check (optional but logged)
  if (packing.batch && poLine.batch && packing.batch !== poLine.batch) {
    return { matched: false, reason: "BATCH_MISMATCH", poLine, barcode, supplierId };
  }

  // Expiry check: must not be expired
  if (packing.expiry) {
    const expiryDate = new Date(packing.expiry);
    if (expiryDate < new Date()) {
      return { matched: false, reason: "EXPIRED", poLine, barcode, supplierId };
    }
  }

  return { matched: true, reason: "MATCHED", poLine, barcode, supplierId };
}

/**
 * Check all packing lines against PO. If any fail, dispatch is BLOCKED.
 */
export function validatePacking(packingLines: SupplierPackingLine[], poItems: POLineItem[]): {
  blocked: boolean;
  results: MatchResult[];
} {
  const results = packingLines.map((line) => matchItem(line, poItems));
  const blocked = results.some((r) => !r.matched);
  return { blocked, results };
}