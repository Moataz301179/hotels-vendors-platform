import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { postInvoiceJournal } from "@/lib/accounting/posting";

const receivingRoles = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"];

/** Record a supplier invoice only after the governed order has been received. */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const invoiceNumber = typeof body?.invoiceNumber === "string" ? body.invoiceNumber.trim() : "";
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const issueDate = body?.issueDate === undefined ? new Date() : new Date(body.issueDate);
  const dueDate = body?.dueDate === undefined ? undefined : new Date(body.dueDate);
  const subtotal = Number(body?.subtotal);
  const vatAmount = Number(body?.vatAmount ?? 0);
  const submittedTotal = Number(body?.total);
  if (!invoiceNumber || !orderId || !Number.isFinite(issueDate.getTime()) || (dueDate && !Number.isFinite(dueDate.getTime())) || !Number.isFinite(subtotal) || subtotal <= 0 || !Number.isFinite(vatAmount) || vatAmount < 0 || !Number.isFinite(submittedTotal) || submittedTotal <= 0) {
    return NextResponse.json({ error: "Invoice number, order, subtotal, VAT amount and total are required." }, { status: 400 });
  }
  if (dueDate && dueDate < issueDate) {
    return NextResponse.json({ error: "Invoice due date cannot be before its issue date." }, { status: 400 });
  }
  // Never infer or invent tax: the submitted commercial values must reconcile exactly.
  // The order belongs to the buyer tenant, while the authenticated supplier
  // belongs to the supplier tenant. Scope supplier submissions through the
  // server-resolved supplier relation, not the buyer-owned order tenantId.
  const order = await prisma.order.findFirst({
    where: actor.platformRole === "SUPPLIER"
      ? {
          id: orderId,
          supplierId: actor.supplierId ?? "",
          supplier: { id: actor.supplierId ?? "", tenantId: actor.tenantId },
          status: { in: ["CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED", "DELIVERED"] },
          paymentGuaranteed: true,
          deletedAt: null,
        }
      : { id: orderId, tenantId: actor.tenantId, status: { in: ["CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED", "DELIVERED"] }, paymentGuaranteed: true, deletedAt: null },
    select: { id: true, tenantId: true, hotelId: true, supplierId: true, subtotal: true, vatAmount: true, shippingCost: true },
  });
  if (!order) return NextResponse.json({ error: "A confirmed, guaranteed order is required." }, { status: 409 });
  const expectedMerchandise = Number(order.subtotal ?? 0);
  const expectedShipping = Number(order.shippingCost ?? 0);
  const expectedVat = Number(order.vatAmount ?? 0);
  const expectedSubtotal = expectedMerchandise + expectedShipping;
  const expectedTotal = expectedSubtotal + expectedVat;
  if (
    Math.abs(subtotal - expectedSubtotal) > 0.01 ||
    Math.abs(vatAmount - expectedVat) > 0.01 ||
    Math.abs(submittedTotal - expectedTotal) > 0.01
  ) {
    return NextResponse.json({
      error: "INVOICE_BASIS_MISMATCH",
      detail: "The supplier invoice must use the order's locked credit-price subtotal, delivery, VAT and total. The cash price is HV's internal economics and is never the invoice basis.",
      expectedSubtotal,
      expectedVat,
      expectedTotal,
      submittedSubtotal: subtotal,
      submittedVat: vatAmount,
      submittedTotal,
    }, { status: 409 });
  }
  if (actor.platformRole !== "SUPPLIER" && actor.platformRole !== "ADMIN" && !receivingRoles.includes(actor.role)) {
    return NextResponse.json({ error: "INVOICE_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    let created!: { id: string; tenantId: string; etaStatus: string };
    const invoice = await prisma.$transaction(async (tx) => {
      created = await tx.invoice.create({
        data: {
          invoiceNumber,
          issueDate,
          dueDate,
          // ETA identity is written only by the official submission worker.
          // A client must never be able to self-declare a clearance UUID.
          status: "DRAFT",
          etaStatus: "PENDING",
          subtotal,
          vatAmount,
          total: submittedTotal,
          netPayable: submittedTotal,
          orderId: order.id,
          hotelId: order.hotelId,
          supplierId: order.supplierId,
          tenantId: order.tenantId,
        },
      });
      const auditLogId=await appendAuditEntry({
        entityName: "INVOICE",
        entityId: created.id,
        actionType: "SUBMITTED",
        tenantId: order.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { orderId: order.id, invoiceNumber, subtotal, vatAmount, total: submittedTotal, etaStatus: created.etaStatus },
      }, tx);
      await appendNetworkTransactionEvent(tx, {
        tenantId: order.tenantId, orderId: order.id, invoiceId: created.id,
        sourceEntityName: 'INVOICE', sourceEntityId: created.id, eventType: 'SUBMITTED',
        actorId: actor.id, actorRole: actor.platformRole, verificationMethod: 'INVOICE_SUBMISSION',
        payload: { invoiceNumber, subtotal, vatAmount, total: submittedTotal, etaStatus: created.etaStatus }, auditLogId,
      });
      return created;
    });

    // Queue the official submission if ETA is enabled. This is the single
    // point that promotes a DRAFT invoice through to the ETA submission
    // worker. Kept outside the transaction: the queue write is non-critical
    // and a queue outage must not roll back an already-persisted invoice.
    if (process.env.ETA_SUBMISSION_ENABLED === "true") {
      try {
        const { addEtaSubmissionJob } = await import("@/lib/eta/queue");
        await addEtaSubmissionJob({
          invoiceId: created.id,
          tenantId: created.tenantId,
          userId: actor.id,
          platformRole: actor.platformRole,
        });
      } catch (queueError) {
        console.error("[invoice] failed to enqueue ETA submission:", queueError);
        // Invoice is already persisted and returned; a queue failure is visible
        // through the etaDeadLetterJob table and the admin DLQ route.
      }
    }

    // Accounting: post the GR/IR debit + AP supplier credit for the recorded
    // invoice. A posting failure is logged, never rolled back (the invoice is
    // the commercial record; the journal is the accounting record). Idempotent
    // via JournalEntry.sourceId.
    let journalEntryNumber: string | null = null;
    try {
      const grn = await prisma.goodsReceiptNote.findFirst({
        where: { orderId: order.id, tenantId: order.tenantId, deletedAt: null, status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
        select: { id: true },
        orderBy: { receivedAt: "desc" },
      });
      const posted = await postInvoiceJournal({
        invoiceId: invoice.id,
        orderId: order.id,
        tenantId: order.tenantId,
        grnId: grn?.id ?? null,
        subtotal: Number(subtotal),
        vatAmount: Number(vatAmount),
        invoiceNumber,
      });
      journalEntryNumber = posted.entryId;
    } catch (postingError) {
      console.error("[invoice] accounting posting failed (commercial invoice unaffected):", postingError);
    }
    return NextResponse.json({ invoice, outcome: { invoice: "DRAFT", eta: invoice.etaStatus }, journalEntryNumber }, { status: 201 });
  } catch (error: unknown) {
    console.error("[invoice] failed to record", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Invoice number already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "INVOICE_COULD_NOT_BE_RECORDED" }, { status: 500 });
  }
}
