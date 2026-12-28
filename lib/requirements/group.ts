import { computePropertyPlan, dayKey, loadPlanDataForGroup, propertiesForActor, type PlanActor } from "./plan";

/**
 * One organisation, many properties: the same property plans the hotel reads
 * one by one, summarised per property and rolled up in a single view. Scope is
 * the shared property rule (tenant, bound hotel, managed hotel tenants for an
 * ADMIN), so a group never sees a property it could not open itself.
 */

export type GroupPropertySummary = {
  propertyId: string;
  property: string;
  city: string;
  roomCount: number | null;
  rows: number;
  fund: number;
  defer: number;
  flag: number;
  spendByCurrency: Record<string, string>;
};

export async function groupPlan(actor: PlanActor, now = new Date()) {
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));
  const properties = await propertiesForActor(actor);
  const batch = await loadPlanDataForGroup(properties, today, days);
  const summaries: GroupPropertySummary[] = [];

  for (const listed of properties) {
    const plan = computePropertyPlan(listed, batch.dataFor(listed), now, today, days);
    const summary: GroupPropertySummary = {
      propertyId: listed.id, property: listed.name, city: listed.city, roomCount: listed.roomCount,
      rows: plan.rows.length, fund: 0, defer: 0, flag: 0, spendByCurrency: {},
    };
    for (const row of plan.rows) {
      if (row.decision === "fund") summary.fund += 1;
      else if (row.decision === "defer") summary.defer += 1;
      else summary.flag += 1;
      const currency = typeof row.evidence.budgetCurrency === "string" ? row.evidence.budgetCurrency : null;
      if (row.spend !== null && currency) {
        summary.spendByCurrency[currency] = (Number(summary.spendByCurrency[currency] ?? 0) + Number(row.spend)).toFixed(2);
      }
    }
    summaries.push(summary);
  }

  const fundedByCurrency: Record<string, string> = {};
  for (const summary of summaries) {
    for (const [currency, amount] of Object.entries(summary.spendByCurrency)) {
      fundedByCurrency[currency] = (Number(fundedByCurrency[currency] ?? 0) + Number(amount)).toFixed(2);
    }
  }

  return {
    from: dayKey(today),
    through: dayKey(new Date(today.getTime() + 6 * 86400000)),
    properties: summaries,
    totals: {
      properties: summaries.length,
      rows: summaries.reduce((sum, item) => sum + item.rows, 0),
      fund: summaries.reduce((sum, item) => sum + item.fund, 0),
      defer: summaries.reduce((sum, item) => sum + item.defer, 0),
      flag: summaries.reduce((sum, item) => sum + item.flag, 0),
      spendByCurrency: fundedByCurrency,
    },
  };
}
