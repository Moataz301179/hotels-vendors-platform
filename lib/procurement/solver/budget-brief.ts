/**
 * Solver — budget, commitment and approval-threshold decision briefs.
 *
 * Derived only from records that already exist:
 *  - DepartmentBudget (ACTIVE budget whose period covers `now`)
 *  - Order open commitments (orders approved/confirmed/in-transit, not yet
 *    delivered or cancelled)
 *  - ProcurementApprovalPolicy (active approval threshold + approvers)
 *
 * Tenant-scoped. No supplier identity, no product-level commercial fields and
 * no external data. Where a department has no established budget the brief is
 * `NO_BUDGET` and available budget is `null` — the Solver never invents a
 * budget or certainty.
 */
import { prisma } from "@/lib/prisma";

export const OPEN_COMMITMENT_STATUSES = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
  "IN_TRANSIT",
  "PARTIALLY_DELIVERED",
] as const;

export type BudgetUrgency = "OVER_BUDGET" | "NEAR_LIMIT" | "WITHIN_BUDGET" | "NO_BUDGET";

export interface BudgetPosition {
  available: number | null;
  utilisationPct: number | null;
  urgency: BudgetUrgency;
}

/**
 * Pure classification of a department's budget position. Remaining ≤ 20% of
 * budget is flagged NEAR_LIMIT; a negative remainder is OVER_BUDGET. A missing
 * budget yields NO_BUDGET with `available: null` (never treated as zero cash).
 */
export function classifyBudgetPosition(input: { budget: number | null; committed: number }): BudgetPosition {
  const committed = Number.isFinite(input.committed) ? Math.max(0, input.committed) : 0;
  if (input.budget == null || !Number.isFinite(input.budget)) {
    return { available: null, utilisationPct: null, urgency: "NO_BUDGET" };
  }
  const budget = Math.max(0, input.budget);
  const available = budget - committed;
  const utilisationPct = budget > 0 ? Math.round((committed / budget) * 10000) / 100 : committed > 0 ? 100 : 0;
  if (available < 0) return { available, utilisationPct, urgency: "OVER_BUDGET" };
  if (budget > 0 && available / budget <= 0.2) return { available, utilisationPct, urgency: "NEAR_LIMIT" };
  return { available, utilisationPct, urgency: "WITHIN_BUDGET" };
}

export interface SolverBudgetBrief {
  departmentId: string;
  departmentName: string;
  departmentCode: string | null;
  budget: number | null;
  committed: number;
  available: number | null;
  utilisationPct: number | null;
  currency: string | null;
  budgetPeriod: { start: string; end: string } | null;
  urgency: BudgetUrgency;
  approvalPolicy: {
    minAmount: number | null;
    maxAmount: number | null;
    primaryApproverId: string;
    secondaryApproverId: string | null;
    requiresDualApproval: boolean;
  } | null;
  evidence: string[];
  brief: string;
  suggestedNext: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
}

export interface SolverBudgetBriefResult {
  generatedAt: string;
  hotelId: string | null;
  budgetScope: "DEPARTMENT_TENANT";
  commitmentScope: "HOTEL" | "TENANT";
  briefs: SolverBudgetBrief[];
  unallocatedCommitments: number;
  unavailableReasons: string[];
}

const toNumber = (value: unknown): number => {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export async function buildSolverBudgetBriefs(params: {
  tenantId: string;
  hotelId?: string | null;
  now?: Date;
}): Promise<SolverBudgetBriefResult> {
  const now = params.now ?? new Date();
  const hotelId = params.hotelId ?? null;

  const [departments, budgets, openOrders, policies] = await Promise.all([
    prisma.department.findMany({
      where: { tenantId: params.tenantId, deletedAt: null },
      select: { id: true, name: true, code: true, isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.departmentBudget.findMany({
      where: {
        tenantId: params.tenantId,
        deletedAt: null,
        status: "ACTIVE",
        periodStart: { lte: now },
        periodEnd: { gte: now },
      },
      select: { departmentId: true, amount: true, currency: true, periodStart: true, periodEnd: true, status: true },
      orderBy: { periodStart: "desc" },
    }),
    prisma.order.findMany({
      where: {
        tenantId: params.tenantId,
        deletedAt: null,
        ...(hotelId ? { hotelId } : {}),
        status: { in: [...OPEN_COMMITMENT_STATUSES] },
      },
      select: { id: true, departmentId: true, subtotal: true, total: true },
    }),
    prisma.procurementApprovalPolicy.findMany({
      where: { tenantId: params.tenantId, deletedAt: null, isActive: true },
      select: { departmentId: true, minAmount: true, maxAmount: true, primaryApproverId: true, secondaryApproverId: true },
    }),
  ]);

  const budgetByDepartment = new Map<string, { amount: number; currency: string; start: Date; end: Date; count: number }>();
  for (const budget of budgets) {
    const current = budgetByDepartment.get(budget.departmentId);
    const amount = toNumber(budget.amount);
    if (!current) {
      budgetByDepartment.set(budget.departmentId, { amount, currency: budget.currency, start: budget.periodStart, end: budget.periodEnd, count: 1 });
    } else {
      current.amount += amount;
      current.count += 1;
    }
  }

  const committedByDepartment = new Map<string, number>();
  let unallocatedCommitments = 0;
  for (const order of openOrders) {
    const value = order.subtotal != null ? toNumber(order.subtotal) : toNumber(order.total);
    if (!order.departmentId) {
      unallocatedCommitments += Math.round(value * 100) / 100;
      continue;
    }
    committedByDepartment.set(order.departmentId, (committedByDepartment.get(order.departmentId) ?? 0) + value);
  }

  const policyForDepartment = (departmentId: string) =>
    policies.find((policy) => policy.departmentId === departmentId)
    ?? policies.find((policy) => policy.departmentId == null)
    ?? null;

  const unavailableReasons: string[] = [];
  if (policies.length === 0) {
    unavailableReasons.push("No active procurement approval policy is configured; approval thresholds are not determined.");
  }
  const briefs: SolverBudgetBrief[] = [];

  for (const department of departments) {
    const budget = budgetByDepartment.get(department.id) ?? null;
    const committedRaw = committedByDepartment.get(department.id) ?? 0;
    const committed = Math.round(committedRaw * 100) / 100;
    const policy = policyForDepartment(department.id);
    if (!budget && committed === 0 && !policy) continue;

    const position = classifyBudgetPosition({ budget: budget ? budget.amount : null, committed });
    const evidence: string[] = [];
    if (budget) {
      evidence.push(`Active budget ${budget.amount.toFixed(2)} ${budget.currency} for ${budget.start.toISOString().slice(0, 10)}–${budget.end.toISOString().slice(0, 10)}${budget.count > 1 ? ` (${budget.count} overlapping budgets summed)` : ""}.`);
    } else {
      evidence.push("No ACTIVE DepartmentBudget covers the current period for this department.");
    }
    evidence.push(`Open commitments ${committed.toFixed(2)} across ${OPEN_COMMITMENT_STATUSES.join(", ")} orders in ${hotelId ? "this property" : "this tenant"}.`);
    if (policy) {
      evidence.push(`Approval policy active${policy.departmentId ? ` for this department` : ` at tenant level`}${policy.minAmount != null ? ` from ${toNumber(policy.minAmount).toFixed(2)}` : ""}${policy.maxAmount != null ? ` up to ${toNumber(policy.maxAmount).toFixed(2)}` : ""}${policy.secondaryApproverId ? " with a secondary approver (dual approval)" : ""}.`);
    } else {
      evidence.push("No active approval policy covers this department.");
    }

    const brief = position.urgency === "NO_BUDGET"
      ? `Department "${department.name}" has open commitments of ${committed.toFixed(2)} but no established budget for the current period; available budget is not determined.`
      : position.urgency === "OVER_BUDGET"
        ? `Department "${department.name}" commitments of ${committed.toFixed(2)} exceed its active budget of ${(budget?.amount ?? 0).toFixed(2)} by ${Math.abs(position.available ?? 0).toFixed(2)}.`
        : position.urgency === "NEAR_LIMIT"
          ? `Department "${department.name}" has used ${position.utilisationPct}% of its active budget; ${position.available?.toFixed(2)} remains before new commitments.`
          : `Department "${department.name}" has ${position.available?.toFixed(2)} available (${position.utilisationPct}% utilised).`;

    const suggestedNext = position.urgency === "NO_BUDGET"
      ? "Establish and approve a department budget for this period before committing further spend."
      : position.urgency === "OVER_BUDGET"
        ? "Do not commit further spend; escalate the over-budget position to the department approver or re-plan the budget."
        : position.urgency === "NEAR_LIMIT"
          ? "Confirm the remaining budget with the approver before the next commitment; consider consolidating demand."
          : "Proceed within the active approval policy for the next purchase.";

    briefs.push({
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code ?? null,
      budget: budget ? Math.round(budget.amount * 100) / 100 : null,
      committed,
      available: position.available == null ? null : Math.round(position.available * 100) / 100,
      utilisationPct: position.utilisationPct,
      currency: budget?.currency ?? null,
      budgetPeriod: budget ? { start: budget.start.toISOString(), end: budget.end.toISOString() } : null,
      urgency: position.urgency,
      approvalPolicy: policy ? {
        minAmount: policy.minAmount == null ? null : toNumber(policy.minAmount),
        maxAmount: policy.maxAmount == null ? null : toNumber(policy.maxAmount),
        primaryApproverId: policy.primaryApproverId,
        secondaryApproverId: policy.secondaryApproverId ?? null,
        requiresDualApproval: Boolean(policy.secondaryApproverId),
      } : null,
      evidence,
      brief,
      suggestedNext,
      confidence: budget ? "HIGH" : committed > 0 ? "MEDIUM" : "LOW",
    });
  }

  if (unallocatedCommitments > 0) {
    unavailableReasons.push(`${unallocatedCommitments.toFixed(2)} of open commitments are not attributed to a department and are excluded from department utilisation.`);
  }

  return {
    generatedAt: now.toISOString(),
    hotelId,
    budgetScope: "DEPARTMENT_TENANT",
    commitmentScope: hotelId ? "HOTEL" : "TENANT",
    briefs,
    unallocatedCommitments,
    unavailableReasons,
  };
}
