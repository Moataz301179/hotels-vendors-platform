/**
 * Procurement autopilot — drafts only.
 *
 * Suggestions from lib/procurement/par-levels.ts are converted into purchase
 * order *drafts*. Every line keeps the arithmetic and evidence that proposed
 * it. There is deliberately no submit, approve or order-creation export: a
 * human must approve a draft before it can become an order.
 */

import {
  buildParLevelSuggestions,
  type DeliveryLine,
  type ProductMeta,
  type RequisitionSuggestion,
} from "./par-levels";
import { projectDemandForProduct, type DemandForecast } from "./demand-forecast";
import { wastageByProduct, type WastageEvent } from "./wastage";

export const DRAFT_ONLY_NOTICE =
  "Draft only — a human must approve this before an order exists.";

export type DraftLineForecast = Pick<DemandForecast, "dailyDemand" | "confidence" | "basis">;

export type PurchaseOrderDraftLine = {
  productId: string;
  sku: string;
  name: string;
  category: string;
  unitOfMeasure: string;
  quantity: number;
  /** Human-readable explanation of this line, including par-level arithmetic. */
  basis: string;
  forecast: DraftLineForecast;
  wastage: { totalQuantity: number; eventCount: number; lastOccurredAt: Date | null };
  sourceHref: string;
};

export type PurchaseOrderDraft = {
  id: string;
  tenantId: string;
  hotelId: string | null;
  status: "DRAFT";
  requiresHumanApproval: true;
  approvalNotice: string;
  createdAt: Date;
  source: "PAR_LEVEL_SUGGESTIONS";
  lines: readonly PurchaseOrderDraftLine[];
};

export type BuildPurchaseOrderDraftInput = {
  id: string;
  tenantId: string;
  hotelId?: string;
  deliveries: readonly DeliveryLine[];
  products: ReadonlyMap<string, ProductMeta>;
  wastage?: readonly WastageEvent[];
  today?: Date;
};

function lineFromSuggestion(
  suggestion: RequisitionSuggestion,
  input: BuildPurchaseOrderDraftInput,
): PurchaseOrderDraftLine {
  const product = suggestion.product;
  const forecast = projectDemandForProduct(product.id, {
    deliveries: input.deliveries.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      occurredAt: line.deliveredAt,
    })),
    wastage: input.wastage ?? [],
    today: input.today,
  });
  const wastage = wastageByProduct(input.wastage ?? []).find((row) => row.productId === product.id);
  const wastageBasis = wastage
    ? `${wastage.totalQuantity} ${product.unitOfMeasure}(s) wasted across ${wastage.eventCount} recorded event(s)`
    : `no wastage recorded for this product`;
  const proposedRate = forecast.dailyDemand === null ? "not projected" : `${forecast.dailyDemand}/day`;
  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    category: product.category,
    unitOfMeasure: product.unitOfMeasure,
    quantity: suggestion.suggestedQuantity,
    basis: `${suggestion.basis} · Demand ${proposedRate} (${forecast.confidence.toLowerCase()} confidence: ${forecast.basis}) · Wastage ${wastageBasis}.`,
    forecast: { dailyDemand: forecast.dailyDemand, confidence: forecast.confidence, basis: forecast.basis },
    wastage: {
      totalQuantity: wastage?.totalQuantity ?? 0,
      eventCount: wastage?.eventCount ?? 0,
      lastOccurredAt: wastage?.lastOccurredAt ?? null,
    },
    sourceHref: suggestion.href,
  };
}

/** Build one reviewable draft. Returns null when the evidence proposes no lines. */
export function buildPurchaseOrderDraft(
  input: BuildPurchaseOrderDraftInput,
): PurchaseOrderDraft | null {
  if (!input.id.trim()) throw new Error("Purchase order draft requires an id.");
  if (!input.tenantId.trim()) throw new Error("Purchase order draft requires a tenantId.");

  const suggestions = buildParLevelSuggestions(input.deliveries, input.products, input.today);
  if (suggestions.length === 0) return null;

  return {
    id: input.id,
    tenantId: input.tenantId,
    hotelId: input.hotelId ?? null,
    status: "DRAFT",
    requiresHumanApproval: true,
    approvalNotice: DRAFT_ONLY_NOTICE,
    createdAt: input.today ?? new Date(),
    source: "PAR_LEVEL_SUGGESTIONS",
    lines: suggestions.map((suggestion) => lineFromSuggestion(suggestion, input)),
  };
}

/** Build drafts for several hotels/products without ever creating an order. */
export function buildPurchaseOrderDrafts(
  inputs: readonly BuildPurchaseOrderDraftInput[],
): PurchaseOrderDraft[] {
  return inputs
    .map((input) => buildPurchaseOrderDraft(input))
    .filter((draft): draft is PurchaseOrderDraft => draft !== null);
}
