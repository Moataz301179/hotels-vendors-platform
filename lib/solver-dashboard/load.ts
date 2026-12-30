import {
  computePropertyPlan,
  dayKey,
  loadPlanDataForGroup,
  propertiesForActor,
  type PlanActor,
} from "@/lib/requirements/plan";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";
import type { SolverPropertyPlan, SolverRequirementRow } from "./model";

/**
 * Loads the real data the Solver decision dashboard may show: the computed
 * requirement plan for every property the actor may reach (the same scope
 * rule as /properties and the requirement-plan API — tenant + bound hotel for
 * HOTEL, managed hotel tenants for ADMIN).
 *
 * Read-only. It writes nothing and creates no directive, approval, version or
 * execution record — those backend pieces do not exist.
 */
export type SolverDashboardScope = {
  platformRole: string;
  tenantId: string;
  hotelId: string | null;
  scope: "hotel" | "tenant";
};

export type SolverDashboardData = {
  generatedAt: string;
  from: string;
  through: string;
  scope: SolverDashboardScope;
  properties: SolverPropertyPlan[];
};

export async function loadSolverDashboard(
  actor: PlanActor & { role?: string | null },
  now = new Date(),
): Promise<SolverDashboardData> {
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, index) => new Date(today.getTime() + index * 86400000));
  const scopeDecision = resolveSolverBriefScope({
    platformRole: actor.platformRole,
    role: actor.role ?? null,
    tenantId: actor.tenantId,
    hotelId: actor.hotelId ?? null,
  });
  // A missing property binding never widens to tenant-wide access. Roles
  // without a valid Solver scope (or without an authorised multi-property
  // role) receive no property data at all.
  if (!scopeDecision.ok) {
    return {
      generatedAt: now.toISOString(),
      from: dayKey(today),
      through: dayKey(days[6]),
      scope: {
        platformRole: actor.platformRole,
        tenantId: actor.tenantId,
        hotelId: actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null,
        scope: actor.platformRole === "ADMIN" ? "tenant" : "hotel",
      },
      properties: [],
    };
  }
  const properties = await propertiesForActor(actor);
  const batch = await loadPlanDataForGroup(properties, today, days);

  const plans: SolverPropertyPlan[] = properties.map((property) => {
    const plan = computePropertyPlan(property, batch.dataFor(property), now, today, days);
    const rows: SolverRequirementRow[] = plan.rows.map((row) => ({
      date: row.date,
      orderBy: row.orderBy,
      productId: row.productId,
      product: row.product,
      unit: row.unit,
      quantity: row.quantity,
      orderQuantity: row.orderQuantity,
      spend: row.spend,
      decision: row.decision,
      impact: row.impact,
      evidence: row.evidence as Record<string, unknown>,
    }));
    return { propertyId: plan.propertyId, property: plan.property, from: plan.from, through: plan.through, rows };
  });

  return {
    generatedAt: now.toISOString(),
    from: dayKey(today),
    through: dayKey(days[6]),
    scope: {
      platformRole: actor.platformRole,
      tenantId: actor.tenantId,
      hotelId: actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null,
      scope: actor.platformRole === "ADMIN" ? "tenant" : "hotel",
    },
    properties: plans,
  };
}
