import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { propertiesForActor } from "@/lib/requirements/plan";
import { pilotPropertyForActor, type PilotActor } from "./access";
import { evaluatePilot, scoreProperty, type PilotPropertyInput, type PilotWeek } from "./scorecard";

const rate = z.number().finite().min(0).max(1).optional();

export const pilotWeeklySchema = z.object({
  week: z.number().int().min(1).max(8),
  invoiceCaptureRate: rate,
  invoiceMatchRate48h: rate,
  exceptionTruePositiveRate: rate,
  exceptionAlertsPerWeek: z.number().finite().min(0).max(10_000).optional(),
  queueOpenDays: z.number().int().min(0).max(7).optional(),
  repeatOrders: z.number().int().min(0).max(100_000).optional(),
  calculatedOpportunities: z.number().int().min(0).max(100_000).optional(),
  ordersChangedByRecord: z.number().int().min(0).max(100_000).optional(),
  unadjudicatedDisputesOver48h: z.number().int().min(0).max(100_000).optional(),
  asksReturned: z.boolean().optional(),
  priceVarianceAtLeast3Pct: z.boolean().optional(),
  firstPoPlaced: z.boolean().optional(),
  whatsappOnlyWeeks: z.number().int().min(0).max(52).optional(),
  hvPersonDaysToFirstReconciliation: z.number().finite().min(0).max(1000).optional(),
  neutralityDemandPersists: z.boolean().optional(),
});

export type PilotWeeklyInput = z.infer<typeof pilotWeeklySchema>;

/** Turn stored weekly metric rows into the scorecard's property input shape. */
export function weeklyRowsToInput(propertyId: string, rows: Array<{ week: number; data: unknown }>): PilotPropertyInput {
  const ordered = [...rows].sort((a, b) => a.week - b.week);
  const weekly: PilotWeek[] = ordered.map((row) => ({ ...(row.data as PilotWeek), week: row.week }));
  const latest = (ordered.at(-1)?.data ?? {}) as Record<string, unknown>;
  const boolean = (value: unknown) => (typeof value === "boolean" ? value : undefined);
  return {
    propertyId,
    weekly,
    asksReturned: boolean(latest.asksReturned),
    priceVarianceAtLeast3Pct: boolean(latest.priceVarianceAtLeast3Pct),
    firstPoPlaced: boolean(latest.firstPoPlaced),
    whatsappOnlyWeeks: typeof latest.whatsappOnlyWeeks === "number" ? latest.whatsappOnlyWeeks : undefined,
    hvPersonDaysToFirstReconciliation: typeof latest.hvPersonDaysToFirstReconciliation === "number" ? latest.hvPersonDaysToFirstReconciliation : undefined,
  };
}

/** Save one week of the pilot scorecard input for a property; returns the per-property criteria score. */
export async function saveWeeklyMetric(actor: PilotActor, propertyId: string, input: PilotWeeklyInput) {
  const property = await pilotPropertyForActor(actor, propertyId);
  await prisma.$transaction(async (tx) => {
    await tx.pilotWeeklyMetric.upsert({
      where: { tenantId_propertyId_week: { tenantId: property.tenantId, propertyId: property.id, week: input.week } },
      update: { data: input, updatedById: actor.id ?? null },
      create: { tenantId: property.tenantId, propertyId: property.id, week: input.week, data: input, updatedById: actor.id ?? null },
    });
    await appendAuditEntry({
      entityName: "HOTEL",
      entityId: property.hotelId,
      actionType: "UPDATED",
      tenantId: property.tenantId,
      actorId: actor.id ?? null,
      actorRole: actor.platformRole,
      changes: { kind: "PILOT_WEEKLY_METRIC", propertyId: property.id, week: input.week, data: input },
    }, tx);
  }, { isolationLevel: "RepeatableRead" });
  return { propertyId: property.id, week: input.week, score: scoreProperty(weeklyRowsToInput(property.id, [{ week: input.week, data: input }])) };
}

/** All stored weekly metrics for one property, oldest week first (for the scorecard form prefill). */
export async function getWeeklyMetrics(actor: PilotActor, propertyId: string) {
  const property = await pilotPropertyForActor(actor, propertyId);
  const rows = await prisma.pilotWeeklyMetric.findMany({ where: { tenantId: property.tenantId, propertyId: property.id }, orderBy: { week: "asc" } });
  return rows.map((row) => ({ week: row.week, data: row.data as PilotWeeklyInput, updatedAt: row.updatedAt.toISOString() }));
}

/**
 * Group pilot verdict from the weekly metrics stored across the properties the
 * actor may reach. Properties without metrics are listed as not yet measured;
 * evaluatePilot still requires 2 properties passing all six criteria.
 */
export async function loadPilotScorecard(actor: PilotActor) {
  const properties = await propertiesForActor(actor);
  const rowsByProperty = new Map<string, Array<{ week: number; data: unknown }>>();
  if (properties.length > 0) {
    // One batched, tenant-scoped read instead of one query per property.
    const rows = await prisma.pilotWeeklyMetric.findMany({
      where: properties.length === 1
        ? { tenantId: properties[0].tenantId, propertyId: properties[0].id }
        : { OR: properties.map((property) => ({ tenantId: property.tenantId, propertyId: property.id })) },
      orderBy: { week: "asc" },
      select: { propertyId: true, week: true, data: true },
    });
    for (const row of rows) {
      const list = rowsByProperty.get(row.propertyId) ?? [];
      list.push({ week: row.week, data: row.data });
      rowsByProperty.set(row.propertyId, list);
    }
  }
  const inputs: PilotPropertyInput[] = [];
  let neutralityDemandPersists = false;
  const listed: Array<{ id: string; name: string; hasMetrics: boolean; lastWeek: number | null }> = [];
  for (const property of properties) {
    const rows = rowsByProperty.get(property.id) ?? [];
    listed.push({ id: property.id, name: property.name, hasMetrics: rows.length > 0, lastWeek: rows.length > 0 ? rows[rows.length - 1].week : null });
    if (rows.length === 0) continue;
    inputs.push(weeklyRowsToInput(property.id, rows));
    const latest = rows[rows.length - 1].data as Record<string, unknown>;
    if (latest.neutralityDemandPersists === true) neutralityDemandPersists = true;
  }
  return {
    verdict: inputs.length > 0 ? evaluatePilot({ properties: inputs, neutralityDemandPersists, expectedProperties: 3 }) : null,
    properties: listed,
  };
}
