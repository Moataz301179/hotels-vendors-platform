import { describe, expect, it } from "vitest";
import {
  buildDecisionHierarchy,
  buildPropertyViews,
  buildRequirementPreview,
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
  it("exposes L0–L3 with all four layers not implemented until persisted layers exist", () => {
    const levels = buildDecisionHierarchy();
    expect(levels.map((level) => level.code)).toEqual(["L0", "L1", "L2", "L3"]);
    for (const level of levels) {
      expect(level.state, level.code).toBe("not_implemented");
      expect(level.stateLabel, level.code).toBe("Not implemented");
      expect(level.dependency.trim().length, level.code).toBeGreaterThan(20);
    }
  });

  it("never presents the requirement rows as an L2 schedule or an L3 execution record", () => {
    const levels = buildDecisionHierarchy();
    const l2 = levels.find((level) => level.code === "L2")!;
    const l3 = levels.find((level) => level.code === "L3")!;
    expect(l2.title).toBe("Weekly category schedule");
    expect(l3.title).toBe("SKU / batch execution lines");
    expect(l2.summary).toContain("preview");
    expect(l2.summary).toContain("not");
    expect(l3.summary).toContain("not execution lines");
    // No level exposes a computed count that would imply an existing stage.
    expect(JSON.stringify(levels)).not.toMatch(/computed_from_recorded_inputs/);
    expect(JSON.stringify(levels)).not.toContain("lineCount");
    for (const level of levels) {
      expect(level.stateLabel).not.toMatch(/^(approved|verified|scheduled|executed)/i);
    }
  });
});

describe("computed requirement plan preview", () => {
  it("is a distinct preview object — not a schedule or execution record", () => {
    const preview = buildRequirementPreview({ lineCount: 3 });
    expect(preview.state).toBe("computed_preview");
    expect(preview.title).toBe("Requirement plan preview (computed)");
    expect(preview.lineCount).toBe(3);
    expect(preview.stateLabel).toContain("not a schedule or execution record");
    expect(preview.summary).toContain("3 product/date requirement rows");
    expect(preview.summary).toContain("not a persisted weekly category schedule (L2)");
    expect(preview.summary).toContain("not an execution or procurement record (L3)");
  });

  it("handles zero computed rows without inventing a schedule", () => {
    const preview = buildRequirementPreview({ lineCount: 0 });
    expect(preview.lineCount).toBe(0);
    expect(preview.summary).toContain("No product/date requirement row");
    expect(preview.summary).toContain("not a schedule or an execution record");
  });
});

describe("solver capability registry", () => {
  it("marks only the requirement plan preview and read-only briefs as available", () => {
    const available = SOLVER_CAPABILITIES.filter((item) => item.status === "available").map((item) => item.id);
    expect(available.sort()).toEqual(["requirement_plan", "solver_briefs"]);
  });

  it("uses budget coverage wording, not funding approval wording, for the requirement plan", () => {
    const summary = capabilityById("requirement_plan").summary;
    expect(summary).toContain("budget coverage");
    expect(summary).toContain("budget covered, deferred or flagged");
    expect(summary).toContain("computed preview");
    expect(summary).not.toMatch(/approves funding|disburses funding|fund /i);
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
    expect(funded.decisionLabel).toBe("Budget covered");
    expect(funded.decisionTone).toBe("positive");
    expect(funded.evidence.map((item) => item.label)).toEqual([
      "Lead time (days)",
      "Order by",
      "FX rate",
      "Budget currency",
      "unknownKey",
    ]);
    expect(flagged.requiredQuantity).toBeNull();
    expect(flagged.decisionLabel).toBe("Flagged");
    expect(flagged.decisionTone).toBe("alert");
  });

  it("uses budget-coverage terminology for every decision label", () => {
    expect(decisionLabel("fund")).toBe("Budget covered");
    expect(decisionLabel("defer")).toBe("Deferred");
    expect(decisionLabel("flag")).toBe("Flagged");
    for (const decision of ["fund", "defer", "flag"]) {
      expect(decisionLabel(decision).toLowerCase()).not.toMatch(/financ|disburs|funded/);
    }
  });

  it("formats evidence values without inventing missing ones", () => {
    const items = formatEvidence({ fxRate: 1, deliveryItemIds: ["a", "b"], forecastId: null, empty: [] });
    expect(items[0]).toEqual({ label: "Forecast record", value: "Not recorded" });
    expect(items.find((item) => item.label === "On-order delivery lines")?.value).toBe("a, b");
    expect(items.find((item) => item.label === "empty")?.value).toBe("None");
  });

  it("counts decisions as budget coverage and keeps unknown decisions in the total only", () => {
    const views = buildPropertyViews([
      plan(),
      plan({
        propertyId: "prop-2",
        rows: [{ ...plan().rows[0], productId: "p3", decision: "defer", evidence: {} }, { ...plan().rows[0], productId: "p4", decision: "flag" }],
      }),
    ]);
    expect(countDecisions(views)).toEqual({ total: 4, covered: 1, deferred: 1, flagged: 2 });
    expect(decisionTone("defer")).toBe("warning");
  });

  it("returns an empty view list when the actor has no property plan", () => {
    expect(buildPropertyViews([])).toEqual([]);
    expect(countDecisions([])).toEqual({ total: 0, covered: 0, deferred: 0, flagged: 0 });
  });
});
