/**
 * Payment-Guarantee Gate — unit tests.
 */
import { evaluatePaymentGuaranteeGate, ROW_MANUAL_WINDOW_DAYS, DLQ_MOVE_REASON_DEADLINE, DLQ_MOVE_REASON_STAFF } from "@/lib/procurement/payment-guarantee";

test("G10: terminal order without paymentGuaranteed=true is blocked", () => {
  expect(evaluatePaymentGuaranteeGate({ paymentGuaranteed: false, status: "CONFIRMED" }).allows).toBe(false);
  expect(evaluatePaymentGuaranteeGate({ paymentGuaranteed: null, status: "DELIVERED" }).allows).toBe(false);
  expect(evaluatePaymentGuaranteeGate({ paymentGuaranteed: null, status: "IN_TRANSIT" }).allows).toBe(false);
});

test("PENDING with paymentGuaranteed=false is allowed per G10", () => {
  expect(evaluatePaymentGuaranteeGate({ paymentGuaranteed: false, status: "PENDING" }).allows).toBe(true);
});

test("passes when paymentGuaranteed=true", () => {
  expect(evaluatePaymentGuaranteeGate({ paymentGuaranteed: true, status: "CONFIRMED" }).allows).toBe(true);
});

test("deadline/DLQ constants", () => {
  expect(ROW_MANUAL_WINDOW_DAYS).toBe(7);
  expect(DLQ_MOVE_REASON_DEADLINE).toBe("deadline_expired");
  expect(DLQ_MOVE_REASON_STAFF).toBe("manual_move");
});
