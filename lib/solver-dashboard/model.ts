/**
 * Solver decision-management dashboard — pure view model.
 *
 * This module defines what the dashboard may truthfully claim. Only pieces
 * that exist in this repository are marked `available`; everything ADR-0002
 * specifies but the codebase does not contain is marked `not_implemented`
 * together with the exact backend dependency, so the UI renders an explicit
 * unavailable state instead of fabricating directives, auditor verdicts,
 * approvals, versions or executions.
 *
 * Nothing here reads demo fixtures, historical proof artifacts or screenshots.
 */

export type SolverCapabilityId =
  | "requirement_plan"
  | "solver_briefs"
  | "directive_hierarchy"
  | "source_allocation"
  | "auditor_assurance"
  | "hotel_approval"
  | "finance_approval"
  | "version_management"
  | "execution_verification"
  | "nightly_loop";

export type SolverCapabilityStatus = "available" | "not_implemented";

export type SolverCapability = {
  id: SolverCapabilityId;
  title: string;
  status: SolverCapabilityStatus;
  /** What is true in source today, or what ADR-0002 specifies but is absent. */
  summary: string;
  /** Concrete backend dependency for anything not implemented. */
  dependency: string;
  /** Source of truth in the repository. */
  source: string;
};

/**
 * Capability registry — kept in code so tests can pin it. Any new capability
 * must flip from `not_implemented` only once its backend exists.
 */
export const SOLVER_CAPABILITIES: readonly SolverCapability[] = [
  {
    id: "requirement_plan",
    title: "Requirement plan (computed)",
    status: "available",
    summary:
      "Computes dated requirement lines per property from recorded occupancy/guests, guest norms, opening stock, period budget, FX, inflation and should-cost rows, and decides fund / defer / flag with its evidence.",
    dependency: "lib/requirements/plan.ts (read) · lib/requirements/sense.ts (inputs)",
    source: "lib/requirements/plan.ts",
  },
  {
    id: "solver_briefs",
    title: "Read-only solver briefs",
    status: "available",
    summary:
      "Read-only decision briefs derived from recorded orders, wastage, funder assignments, supplier performance and departmental budgets. They cannot approve, schedule or execute.",
    dependency:
      "GET /api/v2/intelligence/solver · /api/v2/intelligence/solver/suppliers · /api/v2/intelligence/solver/budget",
    source: "lib/procurement/solver-surface.ts",
  },
  {
    id: "directive_hierarchy",
    title: "L0–L3 directive, schedule & line persistence",
    status: "not_implemented",
    summary:
      "ADR-0002 defines a monthly envelope (L0), category allocation (L1), weekly schedule (L2) and SKU/batch lines (L3) with parent-child budget inheritance and a hash chain. No such records are stored.",
    dependency:
      "No ProcurementPlanDirective / schedule / line models in prisma/schema.prisma; no lib/planning module; no planning principal.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "source_allocation",
    title: "Supplier sourcing inside the plan",
    status: "not_implemented",
    summary:
      "The requirement plan gates on the recorded Product.unitPrice. Selecting the cheapest verified supplier offer that can deliver inside the window is not wired into the plan.",
    dependency:
      "No offer/award model bound to requirement lines; lib/procurement/grid-auction.ts has no caller; supplier-neutral matrix rows are internal and not persisted per plan line.",
    source: "lib/requirements/plan.ts · lib/procurement/grid-auction.ts",
  },
  {
    id: "auditor_assurance",
    title: "Independent assurance (auditor)",
    status: "not_implemented",
    summary:
      "No auditor verdict is recorded for any decision, so no VERIFIED / FLAGGED / REJECTED result exists to display.",
    dependency:
      "No auditor service, verdict model or planning:verify permission; ADR-0002 status is still Proposed.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "hotel_approval",
    title: "Hotel approval",
    status: "not_implemented",
    summary:
      "No approval surface is rendered because there is no persisted decision version to approve and no backend approval operation.",
    dependency:
      "No directive/schedule approval API, no persisted decision version, no planning:approve_* permission and no audit trail implementation for a decision approval.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "finance_approval",
    title: "Finance approval (separate from hotel approval)",
    status: "not_implemented",
    summary:
      "Finance approval is a separate authority in ADR-0002. It does not exist in the backend and is never merged with hotel approval here.",
    dependency:
      "No planning:approve_directive / planning:approve_schedule permission, no finance decision model and no approval endpoint.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "version_management",
    title: "Decision versions, re-solves and SUPERSEDED",
    status: "not_implemented",
    summary:
      "Decisions are recomputed per read; there is no stored version, trigger, evidence hash or SUPERSEDED marker to browse.",
    dependency:
      "No versioned decision model; the requirement plan is computed on read and writes no version rows.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "execution_verification",
    title: "Authorized execution, outcome and reconciliation",
    status: "not_implemented",
    summary:
      "No execution is offered. Any future execution must be bound to the approved decision version, revalidate changed data, use idempotency protection and record the result.",
    dependency:
      "No execution endpoint bound to an approved decision version, no idempotency keyed to a directive, no recorded outcome or reconciliation model.",
    source: "docs/adr/0002-procurement-decision-plane.md",
  },
  {
    id: "nightly_loop",
    title: "Scheduled nightly / weekly re-solve loop",
    status: "not_implemented",
    summary:
      "The plan is only computed when a page or API reads it; there is no scheduled run.",
    dependency:
      "No cron/scheduler entry for the requirement plan or decision plane.",
    source: "docs/PLATFORM-STRATEGY.md",
  },
];

export function capabilityById(id: SolverCapabilityId): SolverCapability {
  const found = SOLVER_CAPABILITIES.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown solver capability: ${id}`);
  return found;
}

// ── Decision hierarchy ───────────────────────────────────────────────────

export type SolverLevelCode = "L0" | "L1" | "L2" | "L3";

export type SolverLevelState = "computed_from_recorded_inputs" | "not_implemented";

export type SolverLevel = {
  code: SolverLevelCode;
  title: string;
  state: SolverLevelState;
  stateLabel: string;
  summary: string;
  /** Backend dependency when the level has no persisted artifact. */
  dependency: string | null;
  /** Number of computed requirement lines represented at this level. */
  lineCount: number | null;
};

/**
 * L0–L3 hierarchy. L0/L1 are always unavailable (no directive model). L2/L3
 * expose the computed requirement plan lines — never presented as an approved
 * schedule or a frozen execution line.
 */
export function buildDecisionHierarchy(input: { lineCount: number }): SolverLevel[] {
  const count = Math.max(0, Math.trunc(input.lineCount));
  return [
    {
      code: "L0",
      title: "Strategic monthly envelope",
      state: "not_implemented",
      stateLabel: "Not implemented",
      summary:
        "ADR-0002 defines a monthly envelope carrying historical spend, occupancy forecast, credit headroom and prior waste. No envelope is stored or approved.",
      dependency:
        "No directive model, no planning:approve_directive permission, no approval endpoint.",
      lineCount: null,
    },
    {
      code: "L1",
      title: "Category allocation",
      state: "not_implemented",
      stateLabel: "Not implemented",
      summary:
        "Category allocation across F&B, consumables, guest supplies, FFE and services with parent-child budget inheritance is specified but not stored.",
      dependency:
        "No category allocation record, no parentDirectiveId hash chain, no tolerance inheritance.",
      lineCount: null,
    },
    {
      code: "L2",
      title: "Weekly requirement schedule",
      state: "computed_from_recorded_inputs",
      stateLabel: "Computed — not an approved schedule",
      summary:
        count > 0
          ? `${count} dated requirement line${count === 1 ? "" : "s"} computed for the next 7 days from recorded Sense inputs. Recomputed on read; no schedule artifact is persisted or approved.`
          : "No dated requirement line can be computed until Sense inputs are recorded for a property in scope.",
      dependency:
        "Computed by lib/requirements/plan.ts. It is not a persisted Schedule and has no directive approval.",
      lineCount: count,
    },
    {
      code: "L3",
      title: "SKU / dated lines",
      state: "computed_from_recorded_inputs",
      stateLabel: "Computed lines — no execution",
      summary:
        count > 0
          ? `${count} SKU line${count === 1 ? "" : "s"} carry a delivery date, order-by date, required and order quantity, spend and evidence. No batch/expiry execution line, GRN match or frozen transaction exists.`
          : "No SKU-level requirement line is computed yet.",
      dependency:
        "Same computed rows as L2; no execution binding, no batch allocation, no outcome recording.",
      lineCount: count,
    },
  ];
}

// ── Computed requirement lines ───────────────────────────────────────────

export type SolverRequirementRow = {
  date: string;
  orderBy: string;
  productId: string;
  product: string;
  unit: string;
  quantity: string | null;
  orderQuantity: string | null;
  spend: string | null;
  decision: string;
  impact: string;
  evidence: Record<string, unknown>;
};

export type SolverPropertyPlan = {
  propertyId: string;
  property: string;
  from: string;
  through: string;
  rows: SolverRequirementRow[];
};

export type SolverDecisionTone = "positive" | "warning" | "alert";

export function decisionTone(decision: string): SolverDecisionTone {
  if (decision === "fund") return "positive";
  if (decision === "defer") return "warning";
  return "alert";
}

export function decisionLabel(decision: string): string {
  if (decision === "fund") return "Fund";
  if (decision === "defer") return "Defer";
  if (decision === "flag") return "Flag";
  return decision;
}

export type SolverEvidenceItem = { label: string; value: string };

const EVIDENCE_LABELS: Record<string, string> = {
  forecastId: "Forecast record",
  openingStockDay: "Opening stock day",
  guestNormDay: "Guest norm day",
  budgetPeriodStart: "Budget period start",
  deliveryItemIds: "On-order delivery lines",
  leadTimeDays: "Lead time (days)",
  orderBy: "Order by",
  shelfLifeDays: "Shelf life (days)",
  seasonalityFactor: "Seasonality factor",
  minOrderQty: "Minimum order quantity",
  orderQuantity: "Order quantity",
  expiredToday: "Expired today",
  agedUnitPrice: "Aged unit price",
  inflationRate: "Annual inflation rate",
  inflationAsOfDay: "Inflation as of",
  fxRate: "FX rate",
  fxSource: "FX source",
  fxAsOfDay: "FX as of",
  fxInverted: "FX inverted",
  revenueCurrency: "Revenue currency",
  fxToRevenue: "FX to revenue currency",
  fxToRevenueAsOfDay: "FX to revenue as of",
  revenueCost: "Cost in revenue currency",
  shouldCost: "Should-cost unit",
  shouldCostCurrency: "Should-cost currency",
  shouldCostAsOfDay: "Should-cost as of",
  shouldCostFxRate: "Should-cost FX rate",
  savingsVsBaseline: "Saving vs should-cost",
  baselineCurrency: "Baseline currency",
  budgetCurrency: "Budget currency",
};

function formatEvidenceValue(value: unknown): string {
  if (value === null || typeof value === "undefined") return "Not recorded";
  if (Array.isArray(value)) return value.length === 0 ? "None" : value.map((item) => String(item)).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Evidence rows in a stable order: known keys first, then any remaining keys. */
export function formatEvidence(evidence: Record<string, unknown>): SolverEvidenceItem[] {
  const known = Object.keys(EVIDENCE_LABELS).filter((key) => key in evidence);
  const rest = Object.keys(evidence).filter((key) => !(key in EVIDENCE_LABELS)).sort();
  return [...known, ...rest].map((key) => ({
    label: EVIDENCE_LABELS[key] ?? key,
    value: formatEvidenceValue(evidence[key]),
  }));
}

export type SolverLineView = {
  key: string;
  propertyId: string;
  property: string;
  date: string;
  orderBy: string;
  productId: string;
  product: string;
  unit: string;
  requiredQuantity: string | null;
  orderQuantity: string | null;
  spend: string | null;
  decision: string;
  decisionLabel: string;
  decisionTone: SolverDecisionTone;
  impact: string;
  evidence: SolverEvidenceItem[];
};

export type SolverPropertyView = {
  propertyId: string;
  property: string;
  from: string;
  through: string;
  lines: SolverLineView[];
};

/** Flatten computed requirement plans into display rows with evidence. */
export function buildPropertyViews(plans: readonly SolverPropertyPlan[]): SolverPropertyView[] {
  return plans.map((plan) => ({
    propertyId: plan.propertyId,
    property: plan.property,
    from: plan.from,
    through: plan.through,
    lines: plan.rows.map((row) => ({
      key: `${plan.propertyId}:${row.date}:${row.productId}`,
      propertyId: plan.propertyId,
      property: plan.property,
      date: row.date,
      orderBy: row.orderBy,
      productId: row.productId,
      product: row.product,
      unit: row.unit,
      requiredQuantity: row.quantity,
      orderQuantity: row.orderQuantity,
      spend: row.spend,
      decision: row.decision,
      decisionLabel: decisionLabel(row.decision),
      decisionTone: decisionTone(row.decision),
      impact: row.impact,
      evidence: formatEvidence(row.evidence ?? {}),
    })),
  }));
}

export type SolverLineCounts = { total: number; fund: number; defer: number; flag: number };

export function countDecisions(views: readonly SolverPropertyView[]): SolverLineCounts {
  const counts: SolverLineCounts = { total: 0, fund: 0, defer: 0, flag: 0 };
  for (const view of views) {
    for (const line of view.lines) {
      counts.total += 1;
      if (line.decision === "fund") counts.fund += 1;
      else if (line.decision === "defer") counts.defer += 1;
      else if (line.decision === "flag") counts.flag += 1;
    }
  }
  return counts;
}

/** Statement of the required contract for any future execution (ADR-0002). */
export const EXECUTION_CONTRACT =
  "Any future execution must be bound to the approved decision version, revalidate changed data, use idempotency protection and record the result.";
