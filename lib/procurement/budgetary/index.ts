/**
 * Procurement + Budgetary Module — 5 engineering layers' core.
 */
export const PROCUREMENT_BUDGETARY = {
  /** PO journey state machine — Zee-gate per Authority Matrix (perPO). */
  poJourney: {
    states: ["DRAFT", "PO_BUILT", "APPROVAL_PENDING", "ZEE_GATE_1", "ZEE_GATE_2", "SOLVER_RECOMMENDED_LIMITS", "SUPPLIER_ONBOARDED", "IN_MOTION", "RECEIVED", "DISPUTE", "CLOSED"] as const,
  },
  /** Solver:10 — AI Recommendation Solver with 10-day wait between approvals. */
  solver10: { SOLVER_WAIT_DAYS: 10 },
  /** Supplier job-queue — BullMQ: math, verification, watch, handlePQCommerceAssignment. */
  supplierQueue: ["math", "verification", "watch", "handlePQCommerceAssignment"] as const,
};
