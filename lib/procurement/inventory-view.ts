/**
 * Inventory view model.
 *
 * Pure projection of on-hand, reorder point and projected days of cover. A
 * missing demand rate is reported as unavailable, never as zero or as a
 * placeholder row.
 */

import type { DemandForecast } from "./demand-forecast";

export type InventoryProduct = {
  id: string;
  sku: string;
  name: string;
  unitOfMeasure: string;
  onHand: number;
  reorderPoint: number;
};

export type InventoryRow = {
  productId: string;
  sku: string;
  name: string;
  unitOfMeasure: string;
  onHand: number;
  reorderPoint: number;
  projectedDaysOfCover: number | null;
  coverBasis: string;
  confidence: DemandForecast["confidence"];
  needsReorder: boolean;
};

export type InventoryView = {
  rows: readonly InventoryRow[];
  /** Plain language used instead of placeholder rows when there is no data. */
  message: string | null;
};

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function buildInventoryView(
  products: readonly InventoryProduct[],
  forecasts: readonly DemandForecast[],
): InventoryView {
  if (products.length === 0) {
    return { rows: [], message: "No inventory data has been recorded yet." };
  }

  const forecastById = new Map(forecasts.map((forecast) => [forecast.productId, forecast]));
  const rows = products.map((product): InventoryRow => {
    const forecast = forecastById.get(product.id);
    const dailyDemand = forecast?.dailyDemand ?? null;
    const hasRate = dailyDemand !== null && Number.isFinite(dailyDemand) && dailyDemand > 0;
    const projectedDaysOfCover = hasRate ? round(product.onHand / dailyDemand, 1) : null;
    const coverBasis = hasRate
      ? `${product.onHand} ${product.unitOfMeasure}(s) on hand / ${dailyDemand} ${product.unitOfMeasure}(s) per day`
      : "Not available — no supported demand history for this product.";
    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      unitOfMeasure: product.unitOfMeasure,
      onHand: product.onHand,
      reorderPoint: product.reorderPoint,
      projectedDaysOfCover,
      coverBasis,
      confidence: forecast?.confidence ?? "LOW",
      needsReorder: product.onHand <= product.reorderPoint,
    };
  });

  return {
    rows,
    message: rows.every((row) => row.projectedDaysOfCover === null)
      ? "Projected days of cover is not available until demand history exists."
      : null,
  };
}
