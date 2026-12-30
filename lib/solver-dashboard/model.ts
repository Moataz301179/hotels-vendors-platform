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
      "Computes product/date requirement rows per property from recorded occupancy/guests, guest norms, opening stock, period budget, FX, inflation and should-cost rows, and gates each row on budget coverage — budget covered, deferred or flagged — with its evidence. It is a computed preview, not a persisted schedule or execution record.",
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

export type SolverLevelState = "not_implemented";

export type SolverLevel = {
  code: SolverLevelCode;
  title: string;
  state: SolverLevelState;
  stateLabel: string;
  summary: string;
  /** Backend dependency — the layer has no persisted artifact. */
  dependency: string;
};

/**
 * L0–L3 hierarchy. None of the four ADR-0002 layers is implemented in this
 * repository: no directive (L0/L1), no persisted weekly category schedule (L2)
 * and no execution lines (L3). The requirement calculator produces
 * product/date requirement rows; those are presented separately as a computed
 * preview (see buildRequirementPreview) and are never counted as L2 or L3
 * artifacts.
 */
export function buildDecisionHierarchy(): SolverLevel[] {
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
    },
    {
      code: "L2",
      title: "Weekly category schedule",
      state: "not_implemented",
      stateLabel: "Not implemented",
      summary:
        "No persisted weekly category schedule exists. The product/date requirement rows computed today are a preview only (shown separately) and do not constitute an approved or completed L2 schedule.",
      dependency:
        "No persisted Schedule artifact, no directive approval and no planning permission. The computed requirement plan is a preview, not an L2 schedule.",
    },
    {
      code: "L3",
      title: "SKU / batch execution lines",
      state: "not_implemented",
      stateLabel: "Not implemented",
      summary:
        "No execution or procurement activity is recorded at this level. Computed requirement rows are planning output, not execution lines.",
      dependency:
        "No execution binding, no batch/expiry allocation, no GRN match, no outcome recording.",
    },
  ];
}

// ── Computed requirement plan preview ────────────────────────────────────

export type SolverRequirementPreview = {
  state: "computed_preview";
  title: string;
  stateLabel: string;
  summary: string;
  /** Number of product/date requirement rows the calculator returns. */
  lineCount: number;
};

/**
 * The requirement calculator (`lib/requirements/plan.ts`) returns product/date
 * requirement rows. They are a computed preview: not a persisted weekly
 * category schedule (L2) and not execution or procurement activity (L3).
 */
export function buildRequirementPreview(input: { lineCount: number }): SolverRequirementPreview {
  const count = Math.max(0, Math.trunc(input.lineCount));
  return {
    state: "computed_preview",
    title: "Requirement plan preview (computed)",
    stateLabel: "Computed preview — not a schedule or execution record",
    summary:
      count > 0
        ? `${count} product/date requirement row${count === 1 ? "" : "s"} computed for the next 7 days from recorded Sense inputs. This is a preview of what lib/requirements/plan.ts currently calculates — not a persisted weekly category schedule (L2) and not an execution or procurement record (L3). Recomputed on read.`
        : "No product/date requirement row can be computed until Sense inputs are recorded for a property in scope. This preview is not a schedule or an execution record.",
    lineCount: count,
  };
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

/**
 * Display labels for the requirement calculator's budget gate. The plan only
 * computes budget coverage — it never approves or disburses funding, so the
 * labels avoid "funded"/"fund" wording.
 */
export function decisionLabel(decision: string): string {
  if (decision === "fund") return "Budget covered";
  if (decision === "defer") return "Deferred";
  if (decision === "flag") return "Flagged";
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

export type SolverLineCounts = { total: number; covered: number; deferred: number; flagged: number };

export function countDecisions(views: readonly SolverPropertyView[]): SolverLineCounts {
  const counts: SolverLineCounts = { total: 0, covered: 0, deferred: 0, flagged: 0 };
  for (const view of views) {
    for (const line of view.lines) {
      counts.total += 1;
      if (line.decision === "fund") counts.covered += 1;
      else if (line.decision === "defer") counts.deferred += 1;
      else if (line.decision === "flag") counts.flagged += 1;
    }
  }
  return counts;
}

/** Statement of the required contract for any future execution (ADR-0002). */
export const EXECUTION_CONTRACT =
  "Any future execution must be bound to the approved decision version, revalidate changed data, use idempotency protection and record the result.";
