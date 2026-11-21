/**
 * FunderReadinessRow — Solver Layer B1.
 *
 * Bridging row written from `FunderReadinessCheck` when the Funder Readiness
 * card flips to RESULT_RECORDED (status → RESULT_RECORDED + resultStatus set).
 * Dead-letter semantics: written once, 7-day manual deadline, moveable by staff
 * to DLQ, mirrors verified `lib/queues/dead-letter.ts`.
 */
export const FunderReadinessRow = {
  tenantId: "TEXT NOT NULL",
  funderReadinessId: "TEXT NOT NULL",
  status: "TEXT NOT NULL DEFAULT 'CHECKLIST_STARTED'",
  gateOutcome: "TEXT NOT NULL DEFAULT 'PENDING'",
  gateReason: "TEXT",
  decidedAt: "TIMESTAMP(3)",
  deadlineAt: "TIMESTAMP(3)",
  dlqMovedAt: "TIMESTAMP(3)",
  dlqReason: "TEXT",
  notified: "TIMESTAMP(3)",
} as const;
