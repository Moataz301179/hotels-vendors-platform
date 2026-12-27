import { describe, expect, it } from "vitest";
import { evaluatePilot, PILOT_THRESHOLDS, type PilotPropertyInput, type PilotWeek } from "@/lib/pilot/scorecard";

const passingWeeks = (count = 8): PilotWeek[] => Array.from({ length: count }, (_, index) => {
  const week = index + 1;
  return {
    week,
    invoiceCaptureRate: 0.94,
    invoiceMatchRate48h: 0.97,
    exceptionTruePositiveRate: 0.85,
    exceptionAlertsPerWeek: 5,
    queueOpenDays: 5,
    repeatOrders: week >= 6 ? 1 : 0,
    calculatedOpportunities: week === 5 ? 1 : 0,
    ordersChangedByRecord: week === 6 ? 1 : 0,
    unadjudicatedDisputesOver48h: 0,
  };
});

const property = (propertyId: string, overrides: Partial<PilotPropertyInput> = {}): PilotPropertyInput => ({
  propertyId,
  weekly: passingWeeks(),
  asksReturned: true,
  priceVarianceAtLeast3Pct: true,
  firstPoPlaced: true,
  whatsappOnlyWeeks: 0,
  hvPersonDaysToFirstReconciliation: 8,
  ...overrides,
});

const three = (overrides: Array<Partial<PilotPropertyInput>> = []) => [
  property("p1", overrides[0] ?? {}),
  property("p2", overrides[1] ?? {}),
  property("p3", overrides[2] ?? {}),
];

describe("pilot scorecard — success criteria", () => {
  it("reports success when at least 2 of 3 properties pass all six criteria and no kill criterion fired", () => {
    const verdict = evaluatePilot({ properties: three() });
    expect(verdict.currentWeek).toBe(8);
    expect(verdict.passing).toBe(3);
    expect(verdict.stop).toBe(false);
    expect(verdict.killHits).toEqual([]);
    expect(verdict.success).toBe(true);
    expect(verdict.properties.every((score) => score.allSix)).toBe(true);
    expect(PILOT_THRESHOLDS.repeatOrdersWeeks6to8).toBe(2);
  });

  it("passes with 2 of 3 properties and fails with 1 of 3", () => {
    const twoOfThree = evaluatePilot({ properties: three([{}, {}, { weekly: passingWeeks().map((week) => ({ ...week, queueOpenDays: 3 })) }]) });
    expect(twoOfThree.passing).toBe(2);
    expect(twoOfThree.success).toBe(true);

    const oneOfThree = evaluatePilot({ properties: three([{}, { weekly: passingWeeks().map((week) => ({ ...week, queueOpenDays: 3 })) }, { weekly: passingWeeks().map((week) => ({ ...week, queueOpenDays: 3 })) }]) });
    expect(oneOfThree.passing).toBe(1);
    expect(oneOfThree.success).toBe(false);
  });

  it("requires invoice capture for three consecutive weeks, repeated orders in weeks 6–8, and both value signals", () => {
    const brokenCapture = passingWeeks().map((week) => ({ ...week, invoiceCaptureRate: [1, 2, 4, 6, 8].includes(week.week) ? 0.95 : 0.5 }));
    const capture = evaluatePilot({ properties: three([{ weekly: brokenCapture }]) });
    expect(capture.properties[0].criteria.invoiceCapture).toBe(false);

    const earlyRepeats = passingWeeks().map((week) => ({ ...week, repeatOrders: week.week <= 2 ? 2 : 0 }));
    const repeat = evaluatePilot({ properties: three([{ weekly: earlyRepeats }]) });
    expect(repeat.properties[0].criteria.repeatBehaviour).toBe(false);

    const noChangedOrder = passingWeeks().map((week) => ({ ...week, ordersChangedByRecord: 0 }));
    const value = evaluatePilot({ properties: three([{ weekly: noChangedOrder }]) });
    expect(value.properties[0].criteria.value).toBe(false);
  });

  it("flags more than 8 exception alerts a week as a failed exception-quality criterion", () => {
    const noisy = passingWeeks().map((week) => ({ ...week, exceptionAlertsPerWeek: 9 }));
    const verdict = evaluatePilot({ properties: three([{ weekly: noisy }]) });
    expect(verdict.properties[0].criteria.exceptionQuality).toBe(false);
  });
});

describe("pilot scorecard — kill criteria", () => {
  it("stops at week 2 when fewer than 2 properties return the four asks", () => {
    const verdict = evaluatePilot({ properties: three([{ weekly: passingWeeks(2), asksReturned: false }, { weekly: passingWeeks(2), asksReturned: false }, { weekly: passingWeeks(2) }]) });
    expect(verdict.stop).toBe(true);
    expect(verdict.killHits.map((hit) => hit.id)).toContain("onboarding-asks");
    expect(verdict.success).toBe(false);
  });

  it("stops at week 3 without a 3% price variance at 2 properties and at week 4 without a first PO", () => {
    const noVariance = evaluatePilot({ properties: three([{ weekly: passingWeeks(3), priceVarianceAtLeast3Pct: false }, { weekly: passingWeeks(3), priceVarianceAtLeast3Pct: false }, { weekly: passingWeeks(3) }]) });
    expect(noVariance.killHits.map((hit) => hit.id)).toContain("no-price-variance");

    const noPo = evaluatePilot({ properties: three([{ weekly: passingWeeks(4), firstPoPlaced: false }, { weekly: passingWeeks(4), firstPoPlaced: false }, { weekly: passingWeeks(4) }]) });
    expect(noPo.killHits.map((hit) => hit.id)).toContain("no-first-po");
  });

  it("stops at week 6 for a low true-positive rate or low usage, and at week 7 for a low invoice match", () => {
    const lowTp = evaluatePilot({ properties: three([{ weekly: passingWeeks(6).map((week) => ({ ...week, exceptionTruePositiveRate: 0.5 })) }, { weekly: passingWeeks(6) }, { weekly: passingWeeks(6) }]) });
    expect(lowTp.killHits.map((hit) => hit.id)).toContain("exception-true-positive");

    const lowUsage = evaluatePilot({ properties: three([{ weekly: passingWeeks(6).map((week) => ({ ...week, queueOpenDays: 1 })) }, { weekly: passingWeeks(6).map((week) => ({ ...week, queueOpenDays: 1 })) }, { weekly: passingWeeks(6) }]) });
    expect(lowUsage.killHits.map((hit) => hit.id)).toContain("no-habit");

    const lowMatch = evaluatePilot({ properties: three([{ weekly: passingWeeks(7).map((week) => ({ ...week, invoiceMatchRate48h: 0.85 })) }, { weekly: passingWeeks(7) }, { weekly: passingWeeks(7) }]) });
    expect(lowMatch.killHits.map((hit) => hit.id)).toContain("invoice-match");
  });

  it("stops on two unresolved disputes, WhatsApp-only churn at two properties, cost over 12 person-days, or a neutrality demand", () => {
    const disputes = evaluatePilot({ properties: three([{ weekly: passingWeeks().map((week) => ({ ...week, unadjudicatedDisputesOver48h: 1 })) }, { weekly: passingWeeks().map((week) => ({ ...week, unadjudicatedDisputesOver48h: 1 })) }, {}]) });
    expect(disputes.killHits.map((hit) => hit.id)).toContain("unadjudicated-disputes");

    const churn = evaluatePilot({ properties: three([{ whatsappOnlyWeeks: 2 }, { whatsappOnlyWeeks: 2 }, {}]) });
    expect(churn.killHits.map((hit) => hit.id)).toContain("whatsapp-only-churn");
    expect(churn.churnProperties).toEqual(["p1", "p2"]);

    const cost = evaluatePilot({ properties: three([{ hvPersonDaysToFirstReconciliation: 13 }, {}, {}]) });
    expect(cost.killHits.map((hit) => hit.id)).toContain("cost-per-property");

    const neutrality = evaluatePilot({ properties: three(), neutralityDemandPersists: true });
    expect(neutrality.killHits.map((hit) => hit.id)).toContain("neutrality");
    expect(neutrality.success).toBe(false);
  });

  it("does not fire future-week kill criteria before that week is recorded", () => {
    const early = evaluatePilot({ properties: three([{ weekly: passingWeeks(1) }, { weekly: passingWeeks(1) }, { weekly: passingWeeks(1) }]) });
    expect(early.currentWeek).toBe(1);
    expect(early.killHits).toEqual([]);
    expect(early.success).toBe(false);
  });
});
