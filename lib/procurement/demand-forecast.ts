/**
 * Evidence-backed demand projection.
 *
 * Demand is derived only from recorded deliveries plus recorded wastage. When
 * the supplied history cannot support a rate, the result is LOW confidence
 * with `dailyDemand: null`; no number is guessed to fill the gap.
 */

import type { WastageEvent } from "./wastage";

const DAY_MS = 86_400_000;

export type DemandDelivery = {
  productId: string;
  quantity: number;
  occurredAt: Date;
};

export type DemandForecast = {
  productId: string;
  /** Units per day in the product's unit of measure; null means unknown. */
  dailyDemand: number | null;
  confidence: "LOW" | "MEDIUM" | "HIGH";
  /** Names the exact history used, or why no rate could be projected. */
  basis: string;
  observationCount: number;
  deliveryCount: number;
  wastageCount: number;
  totalQuantityObserved: number;
  windowDays: number | null;
  firstObservedAt: Date | null;
  lastObservedAt: Date | null;
};

export type DemandForecastInput = {
  /** Include products with no history so the caller sees honest LOW confidence. */
  productIds?: readonly string[];
  deliveries?: readonly DemandDelivery[];
  wastage?: readonly WastageEvent[];
  today?: Date;
  /** Defaults: two dated observations for a rate, three over seven days for HIGH. */
  minObservations?: number;
  highConfidenceObservations?: number;
  highConfidenceWindowDays?: number;
};

type Observation = { quantity: number; occurredAt: Date; source: "DELIVERY" | "WASTAGE" };

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function usableDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function collectObservations(
  productId: string,
  deliveries: readonly DemandDelivery[],
  wastage: readonly WastageEvent[],
  today: Date,
): Observation[] {
  const observations: Observation[] = [];
  for (const delivery of deliveries) {
    if (delivery.productId !== productId) continue;
    if (!Number.isFinite(delivery.quantity) || delivery.quantity <= 0) continue;
    if (!usableDate(delivery.occurredAt) || delivery.occurredAt.getTime() > today.getTime()) continue;
    observations.push({ quantity: delivery.quantity, occurredAt: delivery.occurredAt, source: "DELIVERY" });
  }
  for (const event of wastage) {
    if (event.productId !== productId) continue;
    if (!Number.isFinite(event.quantity) || event.quantity <= 0) continue;
    if (!usableDate(event.occurredAt) || event.occurredAt.getTime() > today.getTime()) continue;
    observations.push({ quantity: event.quantity, occurredAt: event.occurredAt, source: "WASTAGE" });
  }
  return observations.sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
}

/** Pure projection for one product from its own delivery and wastage history. */
export function projectDemandForProduct(
  productId: string,
  input: DemandForecastInput = {},
): DemandForecast {
  const today = usableDate(input.today) ? input.today : new Date();
  const deliveries = input.deliveries ?? [];
  const wastage = input.wastage ?? [];
  const minObservations = input.minObservations ?? 2;
  const highObservations = input.highConfidenceObservations ?? 3;
  const highWindowDays = input.highConfidenceWindowDays ?? 7;

  const observations = collectObservations(productId, deliveries, wastage, today);
  const deliveryCount = observations.filter((item) => item.source === "DELIVERY").length;
  const wastageCount = observations.filter((item) => item.source === "WASTAGE").length;
  const totalQuantityObserved = round(observations.reduce((sum, item) => sum + item.quantity, 0), 2);
  const firstObservedAt = observations[0]?.occurredAt ?? null;
  const lastObservedAt = observations[observations.length - 1]?.occurredAt ?? null;
  const windowDays =
    firstObservedAt && lastObservedAt
      ? round((lastObservedAt.getTime() - firstObservedAt.getTime()) / DAY_MS, 2)
      : null;

  const base = {
    productId,
    observationCount: observations.length,
    deliveryCount,
    wastageCount,
    totalQuantityObserved,
    windowDays,
    firstObservedAt,
    lastObservedAt,
  };

  if (observations.length < minObservations) {
    return {
      ...base,
      dailyDemand: null,
      confidence: "LOW",
      basis: `Only ${observations.length} dated observation(s) in delivery and wastage history (${deliveryCount} delivery, ${wastageCount} wastage); at least ${minObservations} are required. No daily rate projected.`,
    };
  }

  if (!windowDays || windowDays <= 0) {
    return {
      ...base,
      dailyDemand: null,
      confidence: "LOW",
      basis: `${observations.length} dated observations all fall in a zero-day window; a daily rate cannot be derived from them. No rate projected.`,
    };
  }

  const dailyDemand = round(totalQuantityObserved / windowDays, 2);
  const high = observations.length >= highObservations && windowDays >= highWindowDays;
  const confidence = high ? "HIGH" : "MEDIUM";
  return {
    ...base,
    dailyDemand,
    confidence,
    basis: `${deliveryCount} delivery and ${wastageCount} wastage observation(s) over ${windowDays} day(s): ${totalQuantityObserved} units / ${windowDays} days = ${dailyDemand} units/day. Confidence ${confidence} from ${observations.length} dated observations.`,
  };
}

/** One projection per product seen in the supplied inputs, sorted by product id. */
export function projectDemand(input: DemandForecastInput = {}): DemandForecast[] {
  const ids = new Set<string>(input.productIds ?? []);
  for (const delivery of input.deliveries ?? []) ids.add(delivery.productId);
  for (const event of input.wastage ?? []) ids.add(event.productId);
  return [...ids]
    .filter((id) => id.trim().length > 0)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => projectDemandForProduct(id, input));
}
