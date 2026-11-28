import { prisma } from "@/lib/prisma";
import { buildInvoiceMatchResult, type InvoiceMatchComputation } from "@/lib/accounting/invoice-match-service";
import type { OrderMatchGroup, ToleranceRulesByTenant } from "@/lib/accounting/matching";
import { emitInvoiceDisputed, emitInvoiceMatched } from "@/lib/events/workflow-hooks";

export async function computeAndStoreInvoiceMatch(input: { invoiceId: string; tenantId: string; orderId: string; db?: any }) {
  const db = input.db ?? prisma;
  const [orderItems, grns, invoiceLines, tolRules] = await Promise.all([
    db.orderItem.findMany({
      where: { orderId: input.orderId, deletedAt: null },
      select: { id: true, orderId: true, productId: true, quantity: true, unitPrice: true, product: { select: { category: true } }, order: { select: { deliveryDate: true } } },
    }),
    db.goodsReceiptNote.findMany({
      where: { orderId: input.orderId, deletedAt: null },
      select: { id: true, receivedAt: true, lineItems: { select: { id: true, grnId: true, orderItemId: true, productId: true, orderedQuantity: true, receivedQuantity: true, acceptedQuantity: true, rejectedQuantity: true, expiryDate: true } } },
    }),
    db.invoiceLine.findMany({
      where: { invoiceId: input.invoiceId, tenantId: input.tenantId, deletedAt: null },
      select: { id: true, invoiceId: true, orderId: true, productId: true, quantity: true, unitPrice: true, expiryDate: true, etaStatus: true, etaUuid: true },
    }),
    db.toleranceRule.findMany({ where: { tenantId: input.tenantId, status: "ACTIVE" } }),
  ]);

  const toleranceRules: ToleranceRulesByTenant = { [input.tenantId]: {} };
  for (const r of tolRules) {
    (toleranceRules[input.tenantId] as any)[r.category] = {
      category: r.category as any,
      weightTolBps: r.weightTolBps,
      countTolBps: r.countTolBps,
      priceTolBps: r.priceTolBps,
      minExpiryDays: r.minExpiryDays ?? 0,
    };
  }

  const deliveryDate = grns[0]?.receivedAt?.toISOString() ?? (orderItems[0]?.order?.deliveryDate ? new Date(orderItems[0].order.deliveryDate as any).toISOString() : null);
  const group: OrderMatchGroup = {
    orderId: input.orderId,
    poLines: orderItems.map((i: any) => ({
      id: i.id,
      orderId: i.orderId,
      productId: i.productId,
      productCategory: (String(i.product.category).charAt(0).toUpperCase() + String(i.product.category).slice(1).toLowerCase()) as any,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice ?? 0),
      deliveryDate,
    })),
    grnLines: grns.flatMap((g: any) => g.lineItems.map((l: any) => ({
      id: l.id,
      grnId: l.grnId,
      orderItemId: l.orderItemId,
      productId: l.productId,
      orderedQuantity: l.orderedQuantity,
      receivedQuantity: l.receivedQuantity,
      acceptedQuantity: l.acceptedQuantity,
      rejectedQuantity: l.rejectedQuantity,
      expiryDate: l.expiryDate?.toISOString() ?? null,
    }))),
    invoiceLines: invoiceLines.map((l: any) => ({
      id: l.id,
      invoiceId: l.invoiceId,
      orderId: l.orderId,
      productId: l.productId,
      quantity: l.quantity,
      unitPrice: Number(l.unitPrice),
      expiryDate: l.expiryDate?.toISOString() ?? null,
      etaStatus: l.etaStatus ?? undefined,
      etaUuid: l.etaUuid ?? undefined,
    })),
  };

  const computation = buildInvoiceMatchResult({
    tenantId: input.tenantId,
    invoiceId: input.invoiceId,
    groups: [group],
    toleranceRules,
  });

  const stored = await db.$transaction(async (tx: any) => {
    const match = await tx.invoiceMatch.create({
      data: {
        invoiceId: input.invoiceId,
        tenantId: input.tenantId,
        status: computation.status === "MATCHED" ? "SHADOW_MATCHED" : "SHADOW_EXCEPTION",
        passed: computation.passed,
        blockedOrders: computation.blockedOrders,
        computedAt: new Date(),
      },
    });
    if (computation.exceptions.length) {
      await tx.matchException.createMany({
        data: computation.exceptions.map((e) => ({
          matchId: match.id,
          invoiceId: input.invoiceId,
          tenantId: input.tenantId,
          orderId: e.orderId,
          productId: e.productId,
          field: e.field,
          poValue: String(e.poValue),
          grnValue: String(e.grnValue),
          invoiceValue: String(e.invoiceValue),
          diff: e.diff,
          status: "OPEN",
        })),
      });
    }
    return match;
  });

  const actorRole = 'SYSTEM';
  try {
    if (computation.passed) {
      await emitInvoiceMatched(db, { orderId: input.orderId, invoiceId: input.invoiceId, actorRole });
    } else {
      await emitInvoiceDisputed(db, { orderId: input.orderId, invoiceId: input.invoiceId, actorRole });
    }
  } catch (error) {
    console.error('[invoice-match] contract event emission failed', error);
  }
  return { computation, matchId: stored.id };
}
