import { describe, expect, it } from "vitest";
import {
  buildDecisionHierarchy,
  buildPropertyViews,
  capabilityById,
  countDecisions,
  decisionLabel,
  decisionTone,
  EXECUTION_CONTRACT,
  formatEvidence,
  SOLVER_CAPABILITIES,
  type SolverPropertyPlan,
} from "@/lib/solver-dashboard/model";

const plan = (overrides: Partial<SolverPropertyPlan> = {}): SolverPropertyPlan => ({
  propertyId: "prop-1",
  property: "North Wing",
  from: "2026-12-30",
  through: "2027-01-05",
  rows: [
    {
      date: "2026-12-31",
      orderBy: "2026-12-30",
      productId: "prod-rice",
      product: "Jasmine rice 5kg",
      unit: "bag",
      quantity: "4",
      orderQuantity: "6",
      spend: "60.00",
      decision: "fund",
      impact: "Within the period budget.",
      evidence: { leadTimeDays: 1, orderBy: "2026-12-30", budgetCurrency: "EGP", fxRate: 1, unknownKey: "x" },
    },
    {
      date: "2027-01-02",
      orderBy: "2026-12-28",
      productId: "prod-linen",
      product: "Bath towel 70x140",
      unit: "piece",
      quantity: null,
      orderQuantity: null,
      spend: null,
      decision: "flag",
      impact: "Lead time has passed.",
      evidence: {},
    },
  ],
  ...overrides,
});

describe("solver dashboard decision hierarchy", () => {
  it("exposes L0–L3 with L0/L1 not implemented and L2/L3 computed from recorded inputs", () => {
    const levels = buildDecisionHierarchy({ lineCount: 2 });
    expect(levels.map((level) => level.code)).toEqual(["L0", "L1", "L2", "L3"]);
    expect(levels[0].state).toBe("not_implemented");
    expect(levels[1].state).toBe("not_implemented");
    expect(levels[2].state).toBe("computed_from_recorded_inputs");
    expect(levels[3].state).toBe("computed_from_recorded_inputs");
    expect(levels[2].lineCount).toBe(2);
    expect(levels[3].lineCount).toBe(2);
    expect(levels[0].dependency).toBeTruthy();
    expect(levels[1].dependency).toBeTruthy();
  });

  it("never labels a computed level as approved, verified or scheduled", () => {
    for (const level of buildDecisionHierarchy({ lineCount: 5 })) {
      expect(level.stateLabel).not.toMatch(/^(approved|verified|scheduled|executed)/i);
      expect(level.summary).not.toMatch(/is approved/i);
    }
  });

  it("does not invent a line count for levels without stored artifacts", () => {
    const levels = buildDecisionHierarchy({ lineCount: 0 });
    expect(levels[0].lineCount).toBeNull();
    expect(levels[1].lineCount).toBeNull();
    expect(levels[2].lineCount).toBe(0);
  });
});

describe("solver capability registry", () => {
  it("marks only the requirement plan and read-only briefs as available", () => {
    const available = SOLVER_CAPABILITIES.filter((item) => item.status === "available").map((item) => item.id);
    expect(available.sort()).toEqual(["requirement_plan", "solver_briefs"]);
  });

  it("declares an explicit backend dependency for every unimplemented capability", () => {
    const absent = SOLVER_CAPABILITIES.filter((item) => item.status === "not_implemented");
    expect(absent.map((item) => item.id)).toEqual(
      expect.arrayContaining([
        "directive_hierarchy",
        "source_allocation",
        "auditor_assurance",
        "hotel_approval",
        "finance_approval",
        "version_management",
        "execution_verification",
        "nightly_loop",
      ]),
    );
    for (const item of absent) {
      expect(item.dependency.trim().length, item.id).toBeGreaterThan(20);
    }
  });

  it("keeps hotel approval and finance approval as separate capabilities", () => {
    expect(capabilityById("hotel_approval").id).not.toBe(capabilityById("finance_approval").id);
    expect(capabilityById("hotel_approval").title).toBe("Hotel approval");
    expect(capabilityById("finance_approval").title).toBe("Finance approval (separate from hotel approval)");
    expect(capabilityById("finance_approval").summary).toContain("separate authority");
  });

  it("states the execution contract for any future execution", () => {
    expect(EXECUTION_CONTRACT).toContain("approved decision version");
    expect(EXECUTION_CONTRACT).toContain("revalidate changed data");
    expect(EXECUTION_CONTRACT).toContain("idempotency");
    expect(EXECUTION_CONTRACT).toContain("record the result");
  });
});

describe("computed requirement line view model", () => {
  it("maps real plan rows with decisions, quantities, spend and evidence", () => {
    const views = buildPropertyViews([plan()]);
    expect(views).toHaveLength(1);
    const [funded, flagged] = views[0].lines;
    expect(funded.product).toBe("Jasmine rice 5kg");
    expect(funded.requiredQuantity).toBe("4");
    expect(funded.orderQuantity).toBe("6");
    expect(funded.spend).toBe("60.00");
    expect(funded.decision).toBe("fund");
    expect(funded.decisionLabel).toBe("Fund");
    expect(funded.decisionTone).toBe("positive");
    expect(funded.evidence.map((item) => item.label)).toEqual([
      "Lead time (days)",
      "Order by",
      "FX rate",
      "Budget currency",
      "unknownKey",
    ]);
    expect(flagged.requiredQuantity).toBeNull();
    expect(flagged.decisionTone).toBe("alert");
  });

  it("formats evidence values without inventing missing ones", () => {
    const items = formatEvidence({ fxRate: 1, deliveryItemIds: ["a", "b"], forecastId: null, empty: [] });
    expect(items[0]).toEqual({ label: "Forecast record", value: "Not recorded" });
    expect(items.find((item) => item.label === "On-order delivery lines")?.value).toBe("a, b");
    expect(items.find((item) => item.label === "empty")?.value).toBe("None");
  });

  it("counts decisions and keeps unknown decisions in the total only", () => {
    const views = buildPropertyViews([
      plan(),
      plan({
        propertyId: "prop-2",
        rows: [{ ...plan().rows[0], productId: "p3", decision: "defer", evidence: {} }, { ...plan().rows[0], productId: "p4", decision: "flag" }],
      }),
    ]);
    expect(countDecisions(views)).toEqual({ total: 4, fund: 1, defer: 1, flag: 2 });
    expect(decisionTone("defer")).toBe("warning");
    expect(decisionLabel("flag")).toBe("Flag");
  });

  it("returns an empty view list when the actor has no property plan", () => {
    expect(buildPropertyViews([])).toEqual([]);
    expect(countDecisions([])).toEqual({ total: 0, fund: 0, defer: 0, flag: 0 });
  });
});
