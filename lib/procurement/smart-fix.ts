/**
 * Inventory + Cashflow — Smart Fix Autonomy (Part C).
 *
 * The four autonomous fix triggers fired on a blocked/risk path. Every fix is:
 *  - audited (`appendAuditEntry`),
 *  - idempotent (per `(orderId, trigger)`),
 *  - creates a `SavingsLedger`-compatible REALIZED/VERIFIED entry when it runs.
 * All four triggers are EXTERNAL-ROUTED per verified `lib/fintech/external-only.ts`.
 */
export type SmartFixTrigger = "DEPOSIT" | "HIGH_RISK_FACTORING" | "SPLIT_PAYMENT" | "AUTO_LIMIT_EXTENSION";

export const SMART_FIX_TRIGGERS: SmartFixTrigger[] = ["DEPOSIT", "HIGH_RISK_FACTORING", "SPLIT_PAYMENT", "AUTO_LIMIT_EXTENSION"];

export function idempotencyKey(orderId: string, trigger: SmartFixTrigger): string {
  return `smart_fix:${orderId}:${trigger}`;
}

export function isSmartFixTrigger(trigger: string): trigger is SmartFixTrigger {
  return SMART_FIX_TRIGGERS.includes(trigger as SmartFixTrigger);
}

export { SMART_FIX_IDEMPOTENCY, type SmartFixRun };
