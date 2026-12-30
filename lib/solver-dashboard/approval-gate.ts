/**
 * Solver approval gate — checks whether a requirement line decision is within
 * approved bounds.
 *
 * ADR-0002 requires that no L2/L3 artifact can be approved without Finance
 * approval, and no L0/L1 directive can be approved without Finance approval.
 * Since no persisted directives/schedules/lines or approval endpoints exist
 * yet (ADR-0002 is Proposed), this gate is a pre-flight check: it determines
 * whether a requirement line *would* be approvable given the current recorded
 * budget and constraints.
 *
 * This is read-only: it reads budget data and the requirement row, computes
 * whether the decision is within budget constraints, and returns a gate
 * result. It does not create, approve, or mutate any artifact.
 *
 * Hotel purchasing may view and flag lines; Finance approval is a separate
 * authority that does not exist in the backend. This gate never claims finance
 * approval or disbursement — it only states whether the line is within budget
 * constraints and would be eligible for finance approval if that backend
 * existed.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { budgetGate, demandQuantity } from "@/lib/requirements/engine";
import { computePropertyPlan, dayKey, loadPlanDataForGroup, propertiesForActor, type PlanActor } from "@/lib/requirements/plan";
import type { SolverPropertyPlan, SolverRequirementRow } from "./model";

export type ApprovalGateResult = "APPROVABLE" | "NOT_APPROVABLE" | "BUDGET_EXCEEDED" | "MISSING_INPUTS";

export type ApprovalGateLineResult = {
  propertyId: string;
  property: string;
  date: string;
  productId: string;
  product: string;
  original: SolverRequirementRow;
  gate: ApprovalGateResult;
  reason: string;
  budgetAvailable: Prisma.Decimal | null;
  orderQuantity: Prisma.Decimal | null;
};

export type ApprovalGateResultSet = {
  generatedAt: string;
  tenantId: string;
  scope: { platformRole: string; tenantId: string; hotelId: string | null };
  results: ApprovalGateLineResult[];
  summary: { total: number; approvable: number; deferred: number; flagged: number; rejected: number };
};

/**
 * Gate every requirement line for every property the actor may reach.
 * Returns per-line gate results plus a summary.
 *
 * A line is APPROVABLE when its decision is "fund" and the budget allows it.
 * A line is NOT_APPROVABLE when its decision is "defer" or "flag" (not within
 * budget for immediate purchase).
 * A line is BUDGET_EXCEEDED when the order quantity exceeds the available
 * budget.
 * A line is MISSING_INPUTS when required inputs (budget, product price) are
 * missing.
 */
export async function gatePropertyPlans(
  actor: PlanActor & { role?: string | null },
): Promise<ApprovalGateResultSet> {
  const properties = await propertiesForActor(actor);
  const now = new Date();
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));

  const batch = await loadPlanDataForGroup(properties, today, days);

  const results: ApprovalGateLineResult[] = [];

  for (const property of properties) {
    const plan = computePropertyPlan(property, batch.dataFor(property), now, today, days);

    for (const row of plan.rows) {
      const product = await prisma.product.findFirst({
        where: { id: row.productId, deletedAt: null },
        select: { id: true, name: true, unitPrice: true, currency: true, minOrderQty: true },
      });

      let gate: ApprovalGateResult;
      let reason: string;
      let budgetAvailable: Prisma.Decimal | null = null;
      let orderQuantity: Prisma.Decimal | null = null;

      if (!product) {
        gate = "MISSING_INPUTS";
        reason = "product metadata not found";
      } else if (row.decision !== "fund") {
        gate = "NOT_APPROVABLE";
        reason = `decision is ${row.decision}, only "fund" rows are approvable`;
      } else {
        const budget = batch.dataFor(property).requirementBudgetBalances.find(
          b => b.periodStart <= new Date(row.date) && b.periodEnd >= new Date(row.date) && b.currency === (property.revenueCurrency ?? ""),
        );
        budgetAvailable = budget?.available ?? null;

        const demand = new Prisma.Decimal(row.quantity ?? "0");
        const orderQty = row.orderQuantity ? new Prisma.Decimal(row.orderQuantity) : null;
        const gateResult = budgetGate(demand, orderQty, budget.available ?? null);

        if (gateResult.decision === "fund" && orderQty && budgetAvailable && orderQty.lte(budgetAvailable)) {
          gate = "APPROVABLE";
          reason = "within budget and eligible for finance review";
          orderQuantity = orderQty;
        } else if (gateResult.decision === "defer") {
          gate = "NOT_APPROVABLE";
          reason = "deferred: within budget but not approved for immediate purchase";
        } else if (gateResult.decision === "flag") {
          gate = "BUDGET_EXCEEDED";
          reason = "exceeds available budget";
        } else {
          gate = "NOT_APPROVABLE";
          reason = "cannot be approved with current inputs";
        }
      }

      results.push({
        propertyId: property.id,
        property: property.name,
        date: row.date,
        productId: row.productId,
        product: row.product,
        original: row,
        gate,
        reason,
        budgetAvailable,
        orderQuantity,
      });
    }
  }

  const approvable = results.filter(r => r.gate === "APPROVABLE").length;
  const notApprovable = results.filter(r => r.gate === "NOT_APPROVABLE").length;
  const budgetExceeded = results.filter(r => r.gate === "BUDGET_EXCEEDED").length;
  const missingInputs = results.filter(r => r.gate === "MISSING_INPUTS").length;

  return {
    generatedAt: now.toISOString(),
    tenantId: actor.tenantId,
    scope: {
      platformRole: actor.platformRole,
      tenantId: actor.tenantId,
      hotelId: actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null,
    },
    results,
    summary: { total: results.length, approvable, deferred: notApprovable, flagged: budgetExceeded, rejected: missingInputs },
  };
}
