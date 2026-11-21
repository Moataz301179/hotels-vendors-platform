/**
 * Inventory + Cashflow — Payment Guarantee (Part B).
 *
 * Verified hard rules (from the verified spec §2 + guardrails G10):
 *  - G10: "Payment Guarantee Gate: No order may transition to CONFIRMED, IN_TRANSIT, or DELIVERED without order.paymentGuaranteed = true."
 *  - FunderReadinessRow dead-letter semantics (§3.4): live-read `GET /api/v2/funding/readiness`
 *    + direct `FunderReadinessCheck` queries; write bridge rows from Check; 7-day manual
 *    deadline; moveable by staff to DLQ; mirrors verified `lib/queues/dead-letter.ts`.
 */
export function evaluatePaymentGuaranteeGate(order: {
  paymentGuaranteed: boolean | null;
  status: string;
}): { allows: boolean; reason: string; code: string } {
  if (order.paymentGuaranteed !== true && ["CONFIRMED", "IN_TRANSIT", "DELIVERED"].includes(order.status)) {
    return { allows: false, reason: "order.paymentGuaranteed is false and order.status is terminal — G10 hard line.", code: "T259.1" };
  }
  if (order.paymentGuaranteed !== true && order.status === "PENDING") {
    return { allows: true, reason: "PENDING with paymentGuaranteed=false is allowed (per G10).", code: "T259.2" };
  }
  return { allows: true, reason: "Gate pass.", code: "T259.3" };
}

export const DLQ_MOVE_REASON_DEADLINE = "deadline_expired";
export const DLQ_MOVE_REASON_STAFF = "manual_move";
export const ROW_MANUAL_WINDOW_DAYS = 7;

/** Money-moved discipline (Part B §1): no money moves without verified evidence. */
export function verifyMoneyMovedDiscipline(evidence: { etaUuid: string | null; paymentGuaranteed: boolean; grnReceived: boolean }): { ok: boolean; reason: string } {
  if (!evidence.etaUuid) return { ok: false, reason: "ETA UUID missing — no evidence of e-invoice issuance." };
  if (!evidence.paymentGuaranteed) return { ok: false, reason: "order.paymentGuaranteed is false — G10 hard line." };
  if (!evidence.grnReceived) return { ok: false, reason: "GRN not recorded — no receiving evidence." };
  return { ok: true, reason: "Verified: ETA UUID bound, paymentGuaranteed=true, GRN recorded." };
}
