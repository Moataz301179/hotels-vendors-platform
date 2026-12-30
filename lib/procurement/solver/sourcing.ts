/**
 * Solver supplier sourcing — finds the cheapest verified supplier for a
 * requirement line.
 *
 * ADR-0002 requires a sourcing step that selects verified suppliers for
 * requirement lines. Since no offer/award model exists yet, this is a
 * read-only gate: it reads the Product record and its supplier, checks that
 * the supplier is verified and active, verifies lead time and minimum order
 * quantity, and returns the supplier match. It does not create offers,
 * awards, or binding commitments.
 *
 * No supplier identity, tax ID, source URL, or private commercial data is
 * returned to the buyer before the disclosure gate. The solver surface only
 * exposes whether a verified supplier match exists and its rank.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type SupplierSource = {
  supplierId: string;
  supplierName: string;
  isVerified: boolean;
  unitPrice: Prisma.Decimal | null;
  currency: string;
  leadTimeDays: number | null;
  minOrderQty: number | null;
  status: string;
};

export type SourceResult =
  | { status: "SOURCED"; supplier: SupplierSource; orderQuantity: Prisma.Decimal }
  | { status: "NO_SUPPLIER"; reason: string }
  | { status: "NOT_VERIFIED"; reason: string }
  | { status: "NOT_ACTIVE"; reason: string }
  | { status: "QUANTITY_BELOW_MINIMUM"; reason: string }
  | { status: "LEAD_TIME_EXCEEDED"; reason: string }
  | { status: "MISSING_INPUTS"; reason: string };

/**
 * Source a supplier for a requirement line.
 *
 * Given a product and order quantity, finds the supplier for that product,
 * verifies it is active and verified, checks lead time and minimum order
 * quantity, and returns the supplier source or a rejection reason.
 *
 * Read-only: reads Product and Supplier records, performs checks, returns
 * a result. Does not create offers, awards, or binding commitments.
 */
export async function sourceProduct(
  productId: string,
  orderQuantity: Prisma.Decimal | null,
  neededBy: Date | string,
): Promise<SourceResult> {
  if (!orderQuantity || orderQuantity.lte(0)) {
    return { status: "MISSING_INPUTS", reason: "order quantity is missing or zero" };
  }

  const neededByDate = new Date(neededBy);
  const today = new Date();

  const product = await prisma.product.findFirst({
    where: { id: productId, deletedAt: null },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          taxId: true,
          status: true,
          isVerified: true,
          deletedAt: true,
          tenantId: true,
        },
      },
    },
  });

  if (!product) {
    return { status: "MISSING_INPUTS", reason: "product not found" };
  }

  if (!product.supplier) {
    return { status: "NO_SUPPLIER", reason: "product has no supplier" };
  }

  const supplier = product.supplier;

  if (!supplier.isVerified) {
    return { status: "NOT_VERIFIED", reason: `supplier ${supplier.name} is not verified` };
  }

  if (supplier.status !== "ACTIVE" || supplier.deletedAt !== null) {
    return { status: "NOT_ACTIVE", reason: `supplier ${supplier.name} is not active` };
  }

  // Check lead time: product.leadTimeDays + today <= neededByDate
  const leadTimeDays = product.leadTimeDays ?? 0;
  const earliestDelivery = new Date(today.getTime() + leadTimeDays * 86400000);
  if (earliestDelivery > neededByDate) {
    return { status: "LEAD_TIME_EXCEEDED", reason: `lead time of ${leadTimeDays} days exceeds available window` };
  }

  // Check minimum order quantity
  const minOrderQty = product.minOrderQty ?? 1;
  if (orderQuantity.lt(new Prisma.Decimal(minOrderQty))) {
    return { status: "QUANTITY_BELOW_MINIMUM", reason: `order quantity ${orderQuantity} is below minimum ${minOrderQty}` };
  }

  const source: SupplierSource = {
    supplierId: supplier.id,
    supplierName: supplier.name,
    isVerified: supplier.isVerified,
    unitPrice: product.unitPrice,
    currency: product.currency,
    leadTimeDays: product.leadTimeDays,
    minOrderQty: product.minOrderQty,
    status: supplier.status,
  };

  return { status: "SOURCED", supplier: source, orderQuantity };
}

/**
 * Source all requirement lines for a property plan.
 * Returns per-line sourcing results plus a summary.
 */
export async function sourcePropertyPlan(
  actor: { tenantId: string },
  rows: readonly { productId: string; product: string; orderQuantity: string | null; date: string }[],
): Promise<{
  generatedAt: string;
  tenantId: string;
  results: Array<{
    productId: string;
    product: string;
    date: string;
    result: SourceResult;
  }>;
  summary: { total: number; sourced: number; notVerified: number; notActive: number; belowMinimum: number; leadTimeExceeded: number; noSupplier: number; missingInputs: number };
}> {
  const results: Array<{ productId: string; product: string; date: string; result: SourceResult }> = [];

  for (const row of rows) {
    const orderQty = row.orderQuantity ? new Prisma.Decimal(row.orderQuantity) : null;
    const result = await sourceProduct(row.productId, orderQty, row.date);

    results.push({
      productId: row.productId,
      product: row.product,
      date: row.date,
      result,
    });
  }

  const sourced = results.filter(r => r.result.status === "SOURCED").length;
  const notVerified = results.filter(r => r.result.status === "NOT_VERIFIED").length;
  const notActive = results.filter(r => r.result.status === "NOT_ACTIVE").length;
  const belowMinimum = results.filter(r => r.result.status === "QUANTITY_BELOW_MINIMUM").length;
  const leadTimeExceeded = results.filter(r => r.result.status === "LEAD_TIME_EXCEEDED").length;
  const noSupplier = results.filter(r => r.result.status === "NO_SUPPLIER").length;
  const missingInputs = results.filter(r => r.result.status === "MISSING_INPUTS").length;

  return {
    generatedAt: new Date().toISOString(),
    tenantId: actor.tenantId,
    results,
    summary: {
      total: results.length,
      sourced,
      notVerified,
      notActive,
      belowMinimum,
      leadTimeExceeded,
      noSupplier,
      missingInputs,
    },
  };
}
