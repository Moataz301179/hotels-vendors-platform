/**
 * 8-week pilot scorecard.
 *
 * The six success criteria and the kill criteria from
 * docs/research/gtm-onboarding-2026-12.md (section 5.3 and 5.4), as arithmetic
 * rather than opinion. The pilot is free, reconciliation-first and runs on
 * housekeeping consumables; this module never reports success while a kill
 * criterion has fired, and never invents a missing week.
 */

export type PilotWeek = {
  week: number;
  /** Share of category invoices ingested that week, 0–1. */
  invoiceCaptureRate?: number;
  /** Share of invoices matched to PO + GRN within 48 hours, 0–1. */
  invoiceMatchRate48h?: number;
  /** Share of exceptions that turned out to be real, 0–1. */
  exceptionTruePositiveRate?: number;
  exceptionAlertsPerWeek?: number;
  /** Days that week the purchasing manager or FC opened the queue (instrumented). */
  queueOpenDays?: number;
  repeatOrders?: number;
  calculatedOpportunities?: number;
  ordersChangedByRecord?: number;
  unadjudicatedDisputesOver48h?: number;
};

export type PilotPropertyInput = {
  propertyId: string;
  weekly: PilotWeek[];
  /** Week 1–2: the four asks (invoices, par sheet, approver, supplier permission). */
  asksReturned?: boolean;
  /** Week 3: at least one price variance of 3% or more the FC did not know. */
  priceVarianceAtLeast3Pct?: boolean;
  /** Week 3–4: at least one real PO placed through the record. */
  firstPoPlaced?: boolean;
  /** Consecutive weeks the property went WhatsApp-only without explanation. */
  whatsappOnlyWeeks?: number;
  /** HV person-days spent to reach the property's first reconciliation. */
  hvPersonDaysToFirstReconciliation?: number;
};

export type PilotCriterionId =
  | "invoiceCapture"
  | "reconciliationIntegrity"
  | "exceptionQuality"
  | "habit"
  | "repeatBehaviour"
  | "value";

export const PILOT_THRESHOLDS = {
  invoiceCaptureRate: 0.9,
  invoiceCaptureConsecutiveWeeks: 3,
  invoiceMatchRate48h: 0.95,
  invoiceMatchRate48hWeek7: 0.9,
  exceptionTruePositiveRate: 0.8,
  exceptionTruePositiveRateWeek6: 0.6,
  exceptionAlertsPerWeek: 8,
  queueOpenDaysPerWeek: 4,
  queueOpenDaysWeek6: 2,
  repeatOrdersWeeks6to8: 2,
  hvPersonDaysMax: 12,
  propertiesRequired: 2,
} as const;

export type PilotPropertyScore = {
  propertyId: string;
  lastWeek: number;
  criteria: Record<PilotCriterionId, boolean>;
  allSix: boolean;
  churn: boolean;
};

export type PilotKillHit = { id: string; week: number; detail: string };

export type PilotVerdict = {
  currentWeek: number;
  measuredProperties: number;
  expectedProperties: number;
  properties: PilotPropertyScore[];
  passing: number;
  success: boolean;
  churnProperties: string[];
  killHits: PilotKillHit[];
  stop: boolean;
};

const orderedWeeks = (weeks: PilotWeek[]) => [...weeks].sort((a, b) => a.week - b.week);
const latestWeek = (weeks: PilotWeek[]) => orderedWeeks(weeks).at(-1);
const maxConsecutive = (weeks: PilotWeek[], holds: (week: PilotWeek) => boolean) => {
  let best = 0;
  let run = 0;
  for (const week of orderedWeeks(weeks)) {
    run = holds(week) ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
};

/** Score one property against the six success criteria (no kill criteria). */
export function scoreProperty(property: PilotPropertyInput): PilotPropertyScore {
  const T = PILOT_THRESHOLDS;
  const weeks = orderedWeeks(property.weekly);
  const latest = latestWeek(weeks) ?? { week: 0 };
  const total = (pick: (week: PilotWeek) => number | undefined, from = 1, to = 8) =>
    weeks.filter((week) => week.week >= from && week.week <= to).reduce((sum, week) => sum + (pick(week) ?? 0), 0);
  const criteria: Record<PilotCriterionId, boolean> = {
    invoiceCapture: maxConsecutive(weeks, (week) => (week.invoiceCaptureRate ?? 0) >= T.invoiceCaptureRate) >= T.invoiceCaptureConsecutiveWeeks,
    reconciliationIntegrity: (latest.invoiceMatchRate48h ?? 0) >= T.invoiceMatchRate48h,
    exceptionQuality: (latest.exceptionTruePositiveRate ?? 0) >= T.exceptionTruePositiveRate && (latest.exceptionAlertsPerWeek ?? Infinity) <= T.exceptionAlertsPerWeek,
    habit: (latest.queueOpenDays ?? 0) >= T.queueOpenDaysPerWeek,
    repeatBehaviour: total((week) => week.repeatOrders, 6, 8) >= T.repeatOrdersWeeks6to8,
    value: total((week) => week.calculatedOpportunities) >= 1 && total((week) => week.ordersChangedByRecord) >= 1,
  };
  return {
    propertyId: property.propertyId,
    lastWeek: latest.week,
    criteria,
    allSix: Object.values(criteria).every(Boolean),
    churn: (property.whatsappOnlyWeeks ?? 0) >= 2,
  };
}

export function evaluatePilot(input: { properties: PilotPropertyInput[]; neutralityDemandPersists?: boolean; expectedProperties?: number }): PilotVerdict {
  const { properties, neutralityDemandPersists = false } = input;
  const T = PILOT_THRESHOLDS;
  const expectedProperties = input.expectedProperties ?? 3;
  const currentWeek = properties.reduce((max, property) => Math.max(max, ...property.weekly.map((week) => week.week), 0), 0);
  // Count-based kill criteria ("fewer than 2 of 3 properties") are only meaningful
  // once all expected pilot properties have recorded the week. Partial data entry
  // must never be reported as a kill criterion firing.
  const allPropertiesMeasured = properties.length >= expectedProperties;

  const scores: PilotPropertyScore[] = properties.map(scoreProperty);

  const passing = scores.filter((score) => score.allSix).length;
  const count = (holds: (property: PilotPropertyInput) => boolean) => properties.filter(holds).length;
  const killHits: PilotKillHit[] = [];

  if (allPropertiesMeasured && currentWeek >= 2 && count((property) => property.asksReturned === true) < 2) {
    killHits.push({ id: "onboarding-asks", week: 2, detail: "Fewer than 2 of 3 properties returned the four asks by week 2." });
  }
  if (allPropertiesMeasured && currentWeek >= 3 && count((property) => property.priceVarianceAtLeast3Pct === true) < 2) {
    killHits.push({ id: "no-price-variance", week: 3, detail: "No price variance of at least 3% was found at 2 of 3 properties by week 3." });
  }
  if (allPropertiesMeasured && currentWeek >= 4 && count((property) => property.firstPoPlaced === true) < 2) {
    killHits.push({ id: "no-first-po", week: 4, detail: "A first real PO was not placed at 2 of 3 properties by week 4." });
  }
  if (currentWeek >= 6) {
    for (const property of properties) {
      if ((latestWeek(property.weekly)?.exceptionTruePositiveRate ?? 1) < T.exceptionTruePositiveRateWeek6) {
        killHits.push({ id: "exception-true-positive", week: 6, detail: `${property.propertyId}: exception true-positive rate is below 60%.` });
      }
    }
    if (count((property) => (latestWeek(property.weekly)?.queueOpenDays ?? 7) < T.queueOpenDaysWeek6) >= 2) {
      killHits.push({ id: "no-habit", week: 6, detail: "Usage is below 2 days a week at 2 of 3 properties by week 6." });
    }
  }
  if (currentWeek >= 7) {
    for (const property of properties) {
      if ((latestWeek(property.weekly)?.invoiceMatchRate48h ?? 1) < T.invoiceMatchRate48hWeek7) {
        killHits.push({ id: "invoice-match", week: 7, detail: `${property.propertyId}: invoice match is below 90%.` });
      }
    }
  }
  const disputes = properties.reduce((sum, property) => sum + (latestWeek(property.weekly)?.unadjudicatedDisputesOver48h ?? 0), 0);
  if (disputes >= 2) {
    killHits.push({ id: "unadjudicated-disputes", week: currentWeek, detail: `${disputes} disputes are unadjudicated beyond 48 hours.` });
  }
  const churnProperties = scores.filter((score) => score.churn).map((score) => score.propertyId);
  if (churnProperties.length >= 2) {
    killHits.push({ id: "whatsapp-only-churn", week: currentWeek, detail: `${churnProperties.length} properties reverted to WhatsApp-only for two consecutive weeks.` });
  }
  for (const property of properties) {
    if ((property.hvPersonDaysToFirstReconciliation ?? 0) > T.hvPersonDaysMax) {
      killHits.push({ id: "cost-per-property", week: currentWeek, detail: `${property.propertyId}: more than 12 person-days to first reconciliation.` });
    }
  }
  if (neutralityDemandPersists) {
    killHits.push({ id: "neutrality", week: currentWeek, detail: "A group demanded supplier rebates or paid ranking from HV." });
  }

  const stop = killHits.length > 0;
  return {
    currentWeek,
    measuredProperties: properties.length,
    expectedProperties,
    properties: scores,
    passing,
    success: !stop && passing >= T.propertiesRequired,
    churnProperties,
    killHits,
    stop,
  };
}
