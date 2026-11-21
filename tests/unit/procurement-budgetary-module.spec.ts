/**
 * Procurement + Budgetary Module — unit tests.
 */
import { PROCUREMENT_BUDGETARY } from "@/lib/procurement/budgetary/index";

test("PO journey states include Zee-gate and CLOSED", () => {
  const states = PROCUREMENT_BUDGETARY.poJourney.states;
  expect(states).toContain("PO_BUILT");
  expect(states).toContain("ZEE_GATE_1");
  expect(states).toContain("ZEE_GATE_2");
  expect(states).toContain("CLOSED");
});

test("Solver:10 — wait is 10 days between approvals", () => {
  expect(PROCUREMENT_BUDGETARY.solver10.SOLVER_WAIT_DAYS).toBe(10);
});

test("Supplier queue has math, verification, watch, handlePQCommerceAssignment", () => {
  expect(PROCUREMENT_BUDGETARY.supplierQueue.sort()).toEqual(["handlePQCommerceAssignment", "math", "verification", "watch"].sort());
});
