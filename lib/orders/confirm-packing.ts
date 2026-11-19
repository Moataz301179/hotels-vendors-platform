/**
 * Packing confirmation: supplier declares barcode + size + batch + expiry.
 * Match vs PO. If fail, dispatch BLOCKED.
 * Never trusts barcode alone. Never hotel barcode.
 */

import { validatePacking } from "./item-match";
import type { SupplierPackingLine, POLineItem } from "./types";
import type { ConfirmPackingResult } from "./types";

export async function confirmPacking(
  orderId: string,
  correlationId: string,
  packingLines: SupplierPackingLine[],
  poLines: POLineItem[]
): Promise<ConfirmPackingResult> {
  const { blocked, results } = validatePacking(packingLines, poLines);
  return {
    orderId,
    correlationId,
    packingLines,
    validated: !blocked,
    blocked,
    matchResults: results.map((r) => ({ matched: r.matched, reason: r.reason, barcode: r.barcode })),
  };
}

/**
 * Packing state machine: supplier can only confirm if order is CONFIRMED.
 * After confirmation, order moves to IN_TRANSIT.
 */
export function canConfirmPacking(orderStatus: string): boolean {
  return orderStatus === "CONFIRMED";
}