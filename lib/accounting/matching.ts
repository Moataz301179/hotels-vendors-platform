import { prisma } from "@/lib/prisma";

export interface POLine {
  id: string;
  orderId: string;
  productId: string;
  productCategory: "Food" | "Beverage" | "Housekeeping" | "Engineering";
  quantity: number;
  unitPrice: number;
  deliveryDate?: string | null;
}

export interface GRNLineItem {
  id: string;
  grnId: string;
  orderItemId: string;
  productId: string;
  orderedQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  expiryDate?: string | null;
}

export interface InvoiceLine {
  id: string;
  invoiceId: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  expiryDate?: string | null;
  etaStatus?: string;
  etaUuid?: string;
}

export type ToleranceCategory = "Food" | "Beverage" | "Housekeeping" | "Engineering";

export interface ToleranceRule {
  category: ToleranceCategory;
  weightTolBps: number; // bps tolerance for weight-based qty (e.g., 200 = 2%)
  countTolBps: number;  // bps tolerance for count-based qty (e.g., 0 = exact)
  priceTolBps: number;  // bps tolerance for price (e.g., 0 = exact)
  minExpiryDays?: number;
}

export interface ToleranceRulesByTenant {
  [tenantId: string]: Partial<Record<ToleranceCategory, ToleranceRule>>;
}

export interface OrderMatchGroup {
  orderId: string;
  poLines: POLine[];
  grnLines: GRNLineItem[];
  invoiceLines: InvoiceLine[];
}

export interface ThreeWayMismatch {
  orderId: string;
  productId: string;
  field: "QUANTITY" | "PRICE" | "EXPIRY";
  poValue: number | string;
  grnValue: number | string;
  invoiceValue: number | string;
  diff: number;
}

export interface ThreeWayResult {
  passed: boolean;
  blockedOrders: string[];
  mismatches: ThreeWayMismatch[];
}

function tolFraction(tolBps: number): number {
  return Math.abs(tolBps) / 10000; // bps → fraction (200 bps = 0.02 = 2%)
}

function withinTol(a: number, b: number, tolBps: number): boolean {
  if (tolBps === 0) return a === b; // exact match
  const tol = tolFraction(tolBps);
  const denom = Math.max(Math.abs(a), Math.abs(b), 1e-9);
  return Math.abs(a - b) / denom <= tol;
}

/** True when invoice expiry is at least minExpiryDays after delivery date. */
function expiryWithinWindow(invoiceExpiry: string | null, deliveryDate: string | null, minExpiryDays: number): boolean {
  if (minExpiryDays <= 0) return true;
  if (!invoiceExpiry || !deliveryDate) return false;
  const ms = new Date(invoiceExpiry).getTime() - new Date(deliveryDate).getTime();
  return ms >= minExpiryDays * 24 * 60 * 60 * 1000;
}

export function runThreeWayMatch(params: {
  tenantId: string;
  groups: OrderMatchGroup[];
  toleranceRules: ToleranceRulesByTenant;
}): ThreeWayResult {
  const { tenantId, groups, toleranceRules } = params;
  const mismatches: ThreeWayMismatch[] = [];
  const blockedOrders: string[] = [];

  for (const group of groups) {
    const catRules = toleranceRules[tenantId] ?? {};
    // Determine category from first PO line (all lines in same order share category in this impl)
    const primaryCategory = group.poLines[0]?.productCategory ?? "Food";
    const rule = catRules[primaryCategory] ?? {
      countTolBps: 0,
      priceTolBps: 0,
      minExpiryDays: 0,
    };

    const poByProduct = new Map<string, POLine[]>();
    for (const po of group.poLines) {
      const arr = poByProduct.get(po.productId) ?? [];
      arr.push(po);
      poByProduct.set(po.productId, arr);
    }
    const grnByProduct = new Map<string, GRNLineItem[]>();
    for (const g of group.grnLines) {
      const arr = grnByProduct.get(g.productId) ?? [];
      arr.push(g);
      grnByProduct.set(g.productId, arr);
    }
    const invByProduct = new Map<string, InvoiceLine[]>();
    for (const i of group.invoiceLines) {
      const arr = invByProduct.get(i.productId) ?? [];
      arr.push(i);
      invByProduct.set(i.productId, arr);
    }

    const productIds = new Set<string>([...poByProduct.keys(), ...grnByProduct.keys(), ...invByProduct.keys()]);
    for (const productId of productIds) {
      const pos = poByProduct.get(productId) ?? [];
      const grns = grnByProduct.get(productId) ?? [];
      const invs = invByProduct.get(productId) ?? [];

      // For each PO line, compare to GRN + Invoice
      for (const po of pos) {
        // Quantity: PO ordered qty vs GRN accepted qty vs Invoice billed qty
        const poQty = po.quantity;
        const grnQty = grns.reduce((sum, g) => sum + (g.acceptedQuantity ?? 0), 0);
        const invQty = invs.reduce((sum, i) => sum + i.quantity, 0);

        if (!withinTol(poQty, grnQty, rule.countTolBps)) {
          mismatches.push({
            orderId: group.orderId,
            productId,
            field: "QUANTITY",
            poValue: poQty,
            grnValue: grnQty,
            invoiceValue: invQty,
            diff: Math.abs(poQty - grnQty),
          });
        }

        // Price: PO unit price vs Invoice unit price (supplier cash / hotel price)
        const poPrice = po.unitPrice;
        const invPrice = invs[0]?.unitPrice ?? 0;
        if (!withinTol(poPrice, invPrice, rule.priceTolBps)) {
          mismatches.push({
            orderId: group.orderId,
            productId,
            field: "PRICE",
            poValue: poPrice,
            grnValue: 0,
            invoiceValue: invPrice,
            diff: Math.abs(poPrice - invPrice),
          });
        }

        // Expiry: invoice expiry must be >= minExpiryDays after delivery
        const deliveryDate = po.deliveryDate ?? null;
        const invExpiry = invs[0]?.expiryDate ?? null;
        if (!expiryWithinWindow(invExpiry, deliveryDate, rule.minExpiryDays ?? 0)) {
          mismatches.push({
            orderId: group.orderId,
            productId,
            field: "EXPIRY",
            poValue: deliveryDate ?? "",
            grnValue: "",
            invoiceValue: invExpiry ?? "",
            diff: 1,
          });
        }
      }
    }

    const hasMismatch = mismatches.some((m) => m.orderId === group.orderId);
    if (hasMismatch) blockedOrders.push(group.orderId);
  }

  return {
    passed: blockedOrders.length === 0 && mismatches.length === 0,
    blockedOrders,
    mismatches,
  };
}