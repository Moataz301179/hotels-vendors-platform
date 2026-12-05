/**
 * Map a database invoice to the release input, without guessing.
 *
 * Delivery evidence: an ACCEPTED goods receipt note for the order. A partial
 * acceptance does not authorise the full invoice, and a missing receipt note is
 * a refusal, never a silent release.
 */

import type { PrismaClient } from "@prisma/client";
import type { ReleaseInvoiceInput } from "./service";

export type LoadInvoiceResult =
  | { ok: true; invoice: ReleaseInvoiceInput; deliveryField: string }
  | { ok: false; code: string; message: string };

export async function loadReleaseInvoice(
  prisma: PrismaClient,
  input: { invoiceId: string; tenantId: string }
): Promise<LoadInvoiceResult> {
  const invoice = await prisma.invoice.findFirst({
    where: { id: input.invoiceId, tenantId: input.tenantId, deletedAt: null },
    select: {
      id: true,
      invoiceNumber: true,
      etaUuid: true,
      currency: true,
      total: true,
      subtotal: true,
      orderId: true,
      supplierId: true,
      status: true,
      taxInvoiceVerified: true,
    },
  });
  if (!invoice) return { ok: false, code: "INVOICE_NOT_FOUND", message: "no such invoice in this tenant" };
  if (!invoice.taxInvoiceVerified) {
    return { ok: false, code: "RELEASE_PREREQUISITE_MISSING", message: "tax invoice is not verified" };
  }

  const order = await prisma.order.findFirst({
    where: { id: invoice.orderId, tenantId: input.tenantId, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!order) return { ok: false, code: "ORDER_NOT_FOUND", message: "invoice has no order in this tenant" };

  // Delivery evidence is the accepted goods receipt note, not the order's
  // delivery date (which is a plan, not a confirmation).
  const grn = await prisma.goodsReceiptNote.findFirst({
    where: { orderId: invoice.orderId, tenantId: input.tenantId, deletedAt: null },
    orderBy: { receivedAt: "desc" },
    select: { id: true, status: true, receivedAt: true, acceptedAt: true },
  });
  if (!grn) {
    return { ok: false, code: "DELIVERY_NOT_CONFIRMED", message: "no goods receipt note for this order; release is refused" };
  }
  if (grn.status === "PARTIALLY_ACCEPTED") {
    return {
      ok: false,
      code: "PARTIAL_RECEIPT_REQUIRES_REVIEW",
      message: "the goods receipt note is partially accepted; the full invoice cannot be released without review",
    };
  }
  if (grn.status !== "ACCEPTED") {
    return { ok: false, code: "DELIVERY_NOT_CONFIRMED", message: `goods receipt note is ${grn.status}, not ACCEPTED` };
  }
  const deliveryConfirmedAt = grn.acceptedAt ?? grn.receivedAt;
  const deliveryField = `goodsReceiptNote:${grn.id}`;

  const [supplier, hotel] = await Promise.all([
    prisma.supplier.findFirst({
      where: { id: invoice.supplierId, tenantId: input.tenantId },
      select: { name: true, legalName: true, taxId: true, bankAccount: true, bankName: true },
    }),
    prisma.hotel.findFirst({
      where: { tenantId: input.tenantId },
      select: { name: true, legalName: true, taxId: true },
    }),
  ]);
  if (!supplier) return { ok: false, code: "SUPPLIER_NOT_FOUND", message: "invoice has no supplier in this tenant" };
  if (!supplier.bankAccount || !supplier.bankName) {
    return {
      ok: false,
      code: "RELEASE_PREREQUISITE_MISSING",
      message: "supplier has no bank account on file; the funder cannot be instructed",
    };
  }
  if (!hotel) return { ok: false, code: "HOTEL_NOT_FOUND", message: "no hotel profile in this tenant" };
  if (!invoice.etaUuid) {
    return { ok: false, code: "RELEASE_PREREQUISITE_MISSING", message: "invoice has no ETA uuid" };
  }

  const amount = Number(invoice.total ?? invoice.subtotal ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, code: "RELEASE_PREREQUISITE_MISSING", message: "invoice has no positive total" };
  }

  return {
    ok: true,
    deliveryField,
    invoice: {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      etaUuid: invoice.etaUuid,
      amount,
      currency: invoice.currency,
      orderId: invoice.orderId,
      supplierId: invoice.supplierId,
      deliveryConfirmedAt,
      supplier: {
        name: supplier.legalName ?? supplier.name,
        taxId: supplier.taxId,
        bankAccount: supplier.bankAccount,
        bankName: supplier.bankName,
      },
      hotel: { name: hotel.legalName ?? hotel.name, taxId: hotel.taxId },
    },
  };
}
