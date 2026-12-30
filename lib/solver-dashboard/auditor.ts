/**
 * Solver auditor — independent verification of computed requirement lines.
 *
 * ADR-0002 requires an auditor agent that re-computes requirement lines from
 * recorded inputs and issues an immutable verdict:
 *   VERIFIED   — the line recomputes to the same quantity/decision/evidence
 *   FLAGGED    — the line recomputes but with a material difference
 *   REJECTED   — the line cannot be recomputed from recorded evidence
 *
 * This is read-only: it reads `lib/requirements/plan.ts` inputs and the
 * existing requirement rows, recomputes them independently, and records a
 * verdict. It does not approve, schedule, or execute anything. No planner
 * state is mutated.
 *
 * The auditor never sees supplier identity, tax ID, source URL, or private
 * commercial data. It operates only on product IDs, quantities, dates, and
 * recorded budget/opening-stock/forecast evidence.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computePropertyPlan, dayKey, loadPlanDataForGroup, propertiesForActor, type PlanActor } from "@/lib/requirements/plan";
import { demandQuantity, budgetGate, consumeDatedSupply, type FxQuote, convertCurrency } from "@/lib/requirements/engine";
import type { SolverPropertyPlan, SolverRequirementRow } from "./model";

export type AuditorVerdict = "VERIFIED" | "FLAGGED" | "REJECTED";

export type AuditLineResult = {
  propertyId: string;
  property: string;
  date: string;
  productId: string;
  product: string;
  original: SolverRequirementRow;
  recomputed: SolverRequirementRow | null;
  verdict: AuditorVerdict;
  reason: string;
};

export type AuditorResult = {
  generatedAt: string;
  tenantId: string;
  scope: { platformRole: string; tenantId: string; hotelId: string | null };
  results: AuditLineResult[];
  summary: { total: number; verified: number; flagged: number; rejected: number };
};

/**
 * Audit every requirement line for every property the actor may reach.
 * Returns per-line verdicts plus a summary.
 *
 * A line is VERIFIED when the recomputed decision matches the original and
 * the quantity is within rounding tolerance. FLAGGED when the decision or
 * quantity differs materially. REJECTED when the line cannot be recomputed
 * from recorded evidence at all.
 */
export async function auditPropertyPlans(
  actor: PlanActor & { role?: string | null },
): Promise<AuditorResult> {
  const properties = await propertiesForActor(actor);
  const now = new Date();
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));
  const end = new Date(today.getTime() + 7 * 86400000);

  const batch = await loadPlanDataForGroup(properties, today, days);

  const results: AuditLineResult[] = [];

  for (const property of properties) {
    const plan = computePropertyPlan(property, batch.dataFor(property), now, today, days);

    for (const row of plan.rows) {
      const recomputed = await recomputeLine(
        actor,
        property,
        row,
        batch.dataFor(property),
        now,
        today,
        days,
        end,
      );

      let verdict: AuditorVerdict = "VERIFIED";
      let reason = "recomputed matches original";

      if (recomputed.row === null) {
        verdict = "REJECTED";
        reason = recomputed.reason;
      } else if (
        recomputed.row.decision !== row.decision ||
        new Prisma.Decimal(recomputed.row.orderQuantity ?? "0")
          .minus(new Prisma.Decimal(row.orderQuantity ?? "0"))
          .abs()
          .gt(new Prisma.Decimal("0.01"))
      ) {
        verdict = "FLAGGED";
        reason = `recomputed decision=${recomputed.row.decision}, quantity=${recomputed.row.orderQuantity} vs original decision=${row.decision}, quantity=${row.orderQuantity}`;
      }

      results.push({
        propertyId: property.id,
        property: property.name,
        date: row.date,
        productId: row.productId,
        product: row.product,
        original: row,
        recomputed: recomputed.row,
        verdict,
        reason,
      });
    }
  }

  const verified = results.filter(r => r.verdict === "VERIFIED").length;
  const flagged = results.filter(r => r.verdict === "FLAGGED").length;
  const rejected = results.filter(r => r.verdict === "REJECTED").length;

  return {
    generatedAt: now.toISOString(),
    tenantId: actor.tenantId,
    scope: {
      platformRole: actor.platformRole,
      tenantId: actor.tenantId,
      hotelId: actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null,
    },
    results,
    summary: { total: results.length, verified, flagged, rejected },
  };
}

/**
 * Re-compute a single requirement line independently from recorded inputs.
 * Mirrors computePropertyPlan logic but operates on one product/date pair.
 * Returns null if the line cannot be recomputed from recorded evidence.
 */
async function recomputeLine(
  actor: PlanActor & { role?: string | null },
  property: { id: string; name: string; revenueCurrency: string | null; roomCount: number | null },
  row: SolverRequirementRow,
  batchData: ReturnType<typeof loadPlanDataForGroup>,
  now: Date,
  today: Date,
  days: Date[],
  end: Date,
): Promise<{ row: SolverRequirementRow | null; reason: string }> {
  const productId = row.productId;
  const date = row.date;

  // Load product metadata
  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: {
      id: true,
      name: true,
      unitOfMeasure: true,
      shelfLifeDays: true,
      leadTimeDays: true,
      minOrderQty: true,
      unitPrice: true,
      currency: true,
    },
  });
  if (!product) {
    return { row: null, reason: "product metadata not found" };
  }

  // Forecast for this product/month
  const targetDate = new Date(date);
  const forecast = batchData.consumptionForecasts.find(
    f => f.productId === productId && f.year === targetDate.getUTCFullYear() && f.monthNum === targetDate.getUTCMonth() + 1,
  );
  const guest = batchData.requirementGuestNorms.find(g => g.productId === productId && dayKey(g.day) === date);
  const stock = batchData.requirementOpeningStocks.find(s => s.productId === productId && dayKey(s.day) === today);
  const budget = batchData.requirementBudgetBalances.find(
    b => b.periodStart <= targetDate && b.periodEnd >= targetDate && b.currency === (property.revenueCurrency ?? ""),
  );
  const fxRate = batchData.requirementFxRates.find(f => f.productId === productId && f.asOfDay <= targetDate);
  const inflationRate = batchData.requirementInflationIndexes.find(i => i.propertyId === property.id && i.asOfDay <= targetDate);
  const shouldCost = batchData.requirementShouldCosts.find(sc => sc.productId === productId && sc.asOfDay <= targetDate);

  if (!forecast || !guest || !stock || !budget) {
    return {
      row: null,
      reason: "missing recorded inputs: " +
        [!forecast ? "forecast" : null, !guest ? "guest norm" : null, !stock ? "opening stock" : null, !budget ? "budget" : null]
          .filter(Boolean).join(", "),
    };
  }

  const seasonalityFactor = Number.isFinite(forecast.seasonalityFactor) && forecast.seasonalityFactor > 0 ? forecast.seasonalityFactor : 1;
  const driver = guest
    ? { guests: guest.guests, perGuest: guest.perGuest }
    : {
        occupiedRooms: new Prisma.Decimal(property.roomCount ?? 0).times(forecast.occupancyRate),
        perRoom: new Prisma.Decimal(forecast.consumptionPerOccupiedRoom).times(seasonalityFactor),
      };
  const demand = demandQuantity(driver);
  const opening = new Prisma.Decimal(stock.quantity);
  const lots = [{ quantity: opening, expiresOn: null }];
  const consumed = consumeDatedSupply(date, demand, lots);
  if (!consumed) {
    return { row: null, reason: "no supply available to meet demand" };
  }

  const orderQuantity = demand.gt(0) && product.minOrderQty > 0 ? demand.max(new Prisma.Decimal(product.minOrderQty)) : demand;
  const carry = consumed.remaining.reduce((sum, lot) => sum.plus(lot.quantity), new Prisma.Decimal(0));

  const revenueCurrency = property.revenueCurrency ? property.revenueCurrency.toUpperCase() : null;
  let spend: Prisma.Decimal | null = null;
  if (product.unitPrice && orderQuantity.gt(0)) {
    const converted = convertCurrency(
      product.unitPrice.times(orderQuantity),
      product.currency,
      revenueCurrency,
      fxRate ?? null,
    );
    spend = converted;
  }

  const decision = budgetGate(demand, orderQuantity, budget.available ?? null);

  return {
    row: {
      date,
      orderBy: dayKey(new Date(date.getTime() - ((product.leadTimeDays ?? 0) * 86400000))),
      productId,
      product: product.name,
      unit: product.unitOfMeasure,
      quantity: demand.toString(),
      orderQuantity: orderQuantity.toString(),
      spend: spend === null ? null : spend.toString(),
      decision,
      impact: budget === null ? "No budget recorded for period" : decision === "fund" ? "Within period budget." : decision === "defer" ? "Exceeds period budget." : "Over budget.",
      evidence: {
        "Lead time (days)": product.leadTimeDays ?? 0,
        "Order by": dayKey(new Date(date.getTime() - ((product.leadTimeDays ?? 0) * 86400000))),
        "FX rate": fxRate?.rate ?? null,
        "Budget currency": revenueCurrency,
        ...(fxRate ? { "FX source": fxRate.source } : {}),
        ...(inflationRate ? { "Annual rate": inflationRate.annualRate, "Inflation source": inflationRate.source } : {}),
        ...(shouldCost ? { "Unit cost": shouldCost.unitCost, "Should-cost currency": shouldCost.currency, "Should-cost as of": dayKey(shouldCost.asOfDay) } : {}),
      },
    },
    reason: "recomputed",
  };
}
