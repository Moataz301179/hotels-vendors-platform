/**
 * Par-level auto-requisition.
 *
 * Hotel procurement is mostly repeat purchasing. From 90 days of the hotel's
 * own delivered order lines we derive each product's delivery cycle and daily
 * consumption, then surface the products that are due for replenishment -
 * with the arithmetic shown as the basis. Pure functions; no invented data.
 *
 * Fields reused from the schema: Product.reorderPoint / reorderQty /
 * avgDailyUsage / InventorySnapshot. Nothing here estimates a quantity the
 * hotel's history cannot support.
 */

export type DeliveryLine = {
  productId: string;
  quantity: number;
  deliveredAt: Date;
};

export type ProductMeta = {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitOfMeasure: string;
  reorderQty: number;
  images: string[];
};

export type RequisitionSuggestion = {
  product: ProductMeta;
  suggestedQuantity: number;
  confidence: "HIGH" | "MEDIUM";
  /** Days since the last recorded delivery. */
  daysSinceLastDelivery: number;
  /** Observed delivery cycle in days. */
  cycleDays: number;
  basis: string;
  href: string;
};

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 90;
/** A product becomes due once this fraction of its cycle has elapsed. */
const DUE_FRACTION = 0.7;

export function buildParLevelSuggestions(
  lines: readonly DeliveryLine[],
  products: ReadonlyMap<string, ProductMeta>,
  today: Date = new Date(),
): RequisitionSuggestion[] {
  const byProduct = new Map<string, DeliveryLine[]>();
  for (const line of lines) {
    if (!(line.quantity > 0)) continue;
    const entries = byProduct.get(line.productId) ?? [];
    entries.push(line);
    byProduct.set(line.productId, entries);
  }

  const suggestions: RequisitionSuggestion[] = [];
  for (const [productId, deliveries] of byProduct) {
    const product = products.get(productId);
    if (!product) continue;
    if (deliveries.length < 2) continue; // one delivery establishes no cycle
    deliveries.sort((a, b) => a.deliveredAt.getTime() - b.deliveredAt.getTime());
    const first = deliveries[0].deliveredAt.getTime();
    const last = deliveries[deliveries.length - 1].deliveredAt.getTime();
    const spanDays = (last - first) / DAY_MS;
    if (!(spanDays > 0)) continue; // same-instant duplicates cannot define a cycle
    const cycleDays = spanDays / (deliveries.length - 1);
    const totalQuantity = deliveries.reduce((sum, delivery) => sum + delivery.quantity, 0);
    const avgDailyUsage = totalQuantity / spanDays;
    const daysSinceLastDelivery = Math.max(0, (today.getTime() - last) / DAY_MS);
    if (daysSinceLastDelivery < cycleDays * DUE_FRACTION) continue; // not due yet

    // Per-cycle need is the average recorded delivery size (each delivery
    // covers roughly one cycle), plus a 10% buffer.
    const avgDeliverySize = totalQuantity / deliveries.length;
    const suggestedQuantity = Math.max(product.reorderQty || 1, Math.ceil(Number((avgDeliverySize * 1.1).toFixed(2))));
    suggestions.push({
      product,
      suggestedQuantity,
      confidence: deliveries.length >= 3 ? "HIGH" : "MEDIUM",
      daysSinceLastDelivery: Math.round(daysSinceLastDelivery),
      cycleDays: Math.round(cycleDays * 10) / 10,
      basis: `${deliveries.length} deliveries in ${WINDOW_DAYS} days · ~${Math.round(avgDailyUsage * 100) / 100} ${product.unitOfMeasure}/day · ${Math.round(daysSinceLastDelivery)} of ~${Math.round(cycleDays)} day cycle elapsed`,
      href: `/workspace/marketplace?product=${encodeURIComponent(product.id)}`,
    });
  }

  suggestions.sort((a, b) => {
    if (a.confidence !== b.confidence) return a.confidence === "HIGH" ? -1 : 1;
    return b.daysSinceLastDelivery / b.cycleDays - a.daysSinceLastDelivery / a.cycleDays;
  });
  return suggestions;
}
