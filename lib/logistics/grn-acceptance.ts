import { classifyColdChainTemperature } from "./temperature-control";

export type ReceiptOrderLine = { id: string; productId: string; quantity: number; temperatureReq?: string | null };
export type ReceiptLineInput = { orderItemId: string; receivedQuantity: number; acceptedQuantity: number; rejectionReason?: string | null; batchNumber?: string | null; expiryDate?: string | null; conditionNotes?: string | null; temperatureC?: number | null };
export type ValidatedReceiptLine = ReceiptLineInput & { productId: string; orderedQuantity: number; rejectedQuantity: number };
function temperatureRange(requirement: string): { min: number; max: number } | null {
  const normalized = requirement.replace(/[–—]/g, "-").replace(/°|degrees?/gi, "").trim();
  const range = normalized.match(/(-?\d+(?:\.\d+)?)\s*(?:c)?\s*(?:to|-|\.\.)\s*(-?\d+(?:\.\d+)?)/i);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const exact = normalized.match(/(-?\d+(?:\.\d+)?)\s*c\b/i);
  if (exact) return { min: Number(exact[1]), max: Number(exact[1]) };
  if (/\bfrozen\b/i.test(normalized)) return { min: -30, max: -12 };
  if (/\b(chilled|refrigerated|cold)\b/i.test(normalized)) return { min: 2, max: 8 };
  return null;
}

export type ReceiptValidation =
  | { ok: true; lines: ValidatedReceiptLine[]; grnStatus: "ACCEPTED" | "PARTIALLY_ACCEPTED" | "REJECTED"; orderStatus: "PARTIALLY_DELIVERED" | "DELIVERED" }
  | { ok: false; error: string };

export function validateReceipt(
  items: ReceiptOrderLine[],
  previouslyAccepted: Record<string, number>,
  input: ReceiptLineInput[],
): ReceiptValidation {
  if (!Array.isArray(input) || input.length !== items.length) return { ok: false, error: "Receipt must include each purchase order line exactly once." };
  const itemById = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  let totalReceived = 0;
  let totalAccepted = 0;
  let totalRejected = 0;
  let allComplete = true;
  const lines: ValidatedReceiptLine[] = [];

  for (const line of input) {
    const item = itemById.get(line.orderItemId);
    if (!item || seen.has(line.orderItemId)) return { ok: false, error: "Receipt contains an unknown or duplicate purchase order line." };
    seen.add(line.orderItemId);
    const received = line.receivedQuantity;
    const accepted = line.acceptedQuantity;
    if (!Number.isSafeInteger(received) || received < 0 || !Number.isSafeInteger(accepted) || accepted < 0 || accepted > received) {
      return { ok: false, error: "Received and accepted quantities must be valid whole numbers, and accepted cannot exceed received." };
    }
    const prior = previouslyAccepted[item.id] ?? 0;
    if (!Number.isSafeInteger(prior) || prior < 0 || prior + accepted > item.quantity) return { ok: false, error: "Accepted quantity exceeds the remaining purchase order quantity." };
    const rejected = received - accepted;
    const reason = line.rejectionReason?.trim() || null;
    if (rejected > 0 && !reason) return { ok: false, error: "A rejection reason is required for rejected units." };
    if (line.expiryDate && !Number.isFinite(Date.parse(line.expiryDate))) return { ok: false, error: "Expiry dates must be valid dates." };
    if (line.temperatureC != null && (!Number.isFinite(Number(line.temperatureC)) || Number(line.temperatureC) < -60 || Number(line.temperatureC) > 60)) {
      return { ok: false, error: "Temperature readings must be between -60 and 60 degrees Celsius." };
    }
    if (item.temperatureReq && accepted > 0) {
      if (line.temperatureC == null) return { ok: false, error: "A temperature reading is required for accepted temperature-controlled units." };
      const reading = Number(line.temperatureC);
      const verdict = classifyColdChainTemperature(reading);
      // RED: above 6.0 C is a hard rejection. It cannot be accepted, and the
      // receiver cannot waive it by typing a note.
      if (verdict === "REJECT") {
        return { ok: false, error: `Temperature ${reading}C is outside the cold-chain limit (> ${6}C). Reject the units; they cannot be accepted.` };
      }
      // YELLOW: 4.1-6.0 C is a HOLD. It may only be accepted with a recorded
      // human decision, so a condition note is mandatory.
      if (verdict === "HOLD" && !line.conditionNotes?.trim()) {
        return { ok: false, error: `Temperature ${reading}C is on hold (4.1-6.0C). Record a condition note explaining the acceptance decision.` };
      }
      // A product-specific requirement may narrow the accepted band.
      const range = temperatureRange(item.temperatureReq);
      if (range && (reading < range.min || reading > range.max)) {
        return { ok: false, error: `Temperature reading is outside the recorded requirement (${item.temperatureReq}).` };
      }
    }
    if (received > item.quantity - prior) return { ok: false, error: "Received quantity exceeds the remaining purchase order quantity." };
    totalReceived += received;
    totalAccepted += accepted;
    totalRejected += rejected;
    if (prior + accepted < item.quantity) allComplete = false;
    lines.push({ ...line, rejectionReason: reason, productId: item.productId, orderedQuantity: item.quantity, rejectedQuantity: rejected });
  }

  if (totalReceived === 0) return { ok: false, error: "Enter at least one received unit to record a receipt." };
  const grnStatus = totalAccepted === 0 ? "REJECTED" : totalRejected > 0 ? "PARTIALLY_ACCEPTED" : "ACCEPTED";
  return { ok: true, lines, grnStatus, orderStatus: allComplete ? "DELIVERED" : "PARTIALLY_DELIVERED" };
}
