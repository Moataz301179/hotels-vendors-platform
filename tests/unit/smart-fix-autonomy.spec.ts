/**
 * Smart Fix Autonomy — unit tests.
 */
import { SMART_FIX_TRIGGERS, SMART_FIX_IDEMPOTENCY, type SmartFixTrigger } from "@/lib/procurement/smart-fix";

test("four triggers present and named per spec §C", () => {
  expect(SMART_FIX_TRIGGERS.sort()).toEqual(["AUTO_LIMIT_EXTENSION", "DEPOSIT", "HIGH_RISK_FACTORING", "SPLIT_PAYMENT"].sort());
});

test("idempotency key is stable", () => {
  expect(SMART_FIX_IDEMPOTENCY.key("order-1", "DEPOSIT")).toBe("smart_fix:order-1:DEPOSIT");
  expect(SMART_FIX_IDEMPOTENCY.key("order-1", "DEPOSIT")).toBe(SMART_FIX_IDEMPOTENCY.key("order-1", "DEPOSIT"));
});

test("every trigger is a SmartFixTrigger", () => {
  for (const t of SMART_FIX_TRIGGERS) {
    const _check: SmartFixTrigger = t;
    expect(_check).toBeTruthy();
  }
});
