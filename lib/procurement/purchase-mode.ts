/**
 * Purchase-mode router for the private operating record.
 *
 * HV is not a shop. Every purchase falls into one of three private modes:
 *
 *  REPEAT / standard        → PRIVATE_CATALOG: the hotel's contracted price
 *                             with one of ITS approved vendors; 1-tap reorder,
 *                             no RFQ, no public price anywhere.
 *  NEW / variable / project → PRIVATE_RFQ: sent only to the hotel's approved
 *                             vendors (3–5), compared on LANDED cost.
 *  EMERGENCY / spot buy     → FAST_RFQ: 2-hour quote window with a delivery
 *                             SLA attached.
 *
 * Pure decision logic; data resolution lives beside it.
 */

export type PurchaseMode = "PRIVATE_CATALOG" | "PRIVATE_RFQ" | "FAST_RFQ";

export type PurchaseModeInputs = {
  hasValidContractedPrice: boolean;
  isEmergency?: boolean;
};

export type PurchaseModeDecision = {
  mode: PurchaseMode;
  responseWindowHours: number | null;
  inviteCap: number | null;
  compareOn: "landed_cost" | "contracted_price";
  reason: string;
};

export function choosePurchaseMode(inputs: PurchaseModeInputs): PurchaseModeDecision {
  if (inputs.isEmergency) {
    return {
      mode: "FAST_RFQ",
      responseWindowHours: 2,
      inviteCap: 5,
      compareOn: "landed_cost",
      reason: "Emergency buy: 2-hour quote window with a delivery SLA, sent only to approved vendors.",
    };
  }
  if (inputs.hasValidContractedPrice) {
    return {
      mode: "PRIVATE_CATALOG",
      responseWindowHours: null,
      inviteCap: null,
      compareOn: "contracted_price",
      reason: "A valid contracted price exists with an approved vendor: reorder directly, no RFQ.",
    };
  }
  return {
    mode: "PRIVATE_RFQ",
    responseWindowHours: 24,
    inviteCap: 5,
    compareOn: "landed_cost",
    reason: "No valid contracted price: private RFQ to the hotel's approved vendors, compared on landed cost.",
  };
}

export function isPriceValidAt(price: { validFrom: Date; validUntil: Date | null }, at: Date = new Date()): boolean {
  return price.validFrom.getTime() <= at.getTime() && (price.validUntil == null || price.validUntil.getTime() >= at.getTime());
}
