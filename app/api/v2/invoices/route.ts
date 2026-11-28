import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { appendNetworkTransactionEvent } from "@/lib/procurement/network-transaction-ledger";
import { computeAndStoreInvoiceMatch } from "@/lib/accounting/invoice-match-db";
import { isInvoiceMatchShadowEnabled } from "@/lib/accounting/invoice-match-flag";

const receivingRoles = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"];

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole === 'HOTEL' && actor.role === 'RECEIVING_CLERK') {
    return NextResponse.json({ error: 'INVOICE_ROLE_REQUIRED' }, { status: 403 });
  }
  const where = actor.platformRole === "ADMIN"
    ? { deletedAt: null }
    : actor.platformRole === "SUPPLIER"
      ? { supplierId: actor.supplierId ?? "__unassigned__", supplier: { id: actor.supplierId ?? "__unassigned__", tenantId: actor.tenantId }, deletedAt: null }
      : { tenantId: actor.tenantId, deletedAt: null };
  const invoices = await prisma.invoice.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true, invoiceNumber: true, status: true, etaStatus: true, etaUuid: true,
      issueDate: true, dueDate: true, currency: true, subtotal: true, vatAmount: true, total: true, netPayable: true,
      orderId: true, hotelId: true, createdAt: true,
      hotel: { select: { name: true } },
      supplier: { select: { name: true } },
    },
  });
  return NextResponse.json({ invoices });
}

/** Record a supplier invoice only after the governed order has been received. */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  const body = await req.json().catch(() => null);
  const invoiceNumber = typeof body?.invoiceNumber === "string" ? body.invoiceNumber.trim() : "";
  const orderId = typeof body?.orderId === "string" ? body.orderId : "";
  const issueDate = body?.issueDate === undefined ? new Date() : new Date(body.issueDate);
  const dueDate = body?.dueDate === undefined ? undefined : new Date(body.dueDate);
  const subtotal = Number(body?.subtotal);
  const vatAmount = Number(body?.vatAmount ?? 0);
  const total = Number(body?.total);
  const lines = Array.isArray(body?.lines) ? body.lines : [];
  if (!invoiceNumber || !orderId || !Number.isFinite(issueDate.getTime()) || (dueDate && !Number.isFinite(dueDate.getTime())) || !Number.isFinite(subtotal) || subtotal <= 0 || !Number.isFinite(vatAmount) || vatAmount < 0 || !Number.isFinite(total) || total <= 0) {
    return NextResponse.json({ error: "Invoice number, order, subtotal, VAT amount and total are required." }, { status: 400 });
  }
  for (const line of lines) {
    const qty = Number(line?.quantity);
    const unitPrice = Number(line?.unitPrice);
    if (typeof line?.productId !== 'string' || !line.productId || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      return NextResponse.json({ error: "Each invoice line requires productId, positive quantity, and non-negative unitPrice." }, { status: 400 });
    }
  }
  if (dueDate && dueDate < issueDate) {
    return NextResponse.json({ error: "Invoice due date cannot be before its issue date." }, { status: 400 });
  }
  // Never infer or invent tax: the submitted commercial values must reconcile exactly.
  if (Math.abs(total - (subtotal + vatAmount)) > 0.01) {
    return NextResponse.json({ error: "Invoice total must equal subtotal plus the explicitly supplied VAT amount." }, { status: 400 });
  }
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
    select: { id: true, tenantId: true, hotelId: true, supplierId: true },
  });
  if (!order) return NextResponse.json({ error: "A confirmed, guaranteed order is required." }, { status: 409 });
  if (actor.platformRole !== "SUPPLIER" && actor.platformRole !== "ADMIN" && !receivingRoles.includes(actor.role)) {
    return NextResponse.json({ error: "INVOICE_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    const invoice = await prisma.$transaction(async (tx) => {
      const created = await tx.invoice.create({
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
          total,
          netPayable: total,
          orderId: order.id,
          hotelId: order.hotelId,
          supplierId: order.supplierId,
          tenantId: order.tenantId,
          ...(lines.length ? {
            invoiceLines: {
              create: lines.map((line: any) => ({
                tenantId: order.tenantId,
                orderId: order.id,
                productId: line.productId,
                quantity: Number(line.quantity),
                unitPrice: Number(line.unitPrice),
                expiryDate: line.expiryDate ? new Date(line.expiryDate) : undefined,
              })),
            },
          } : {}),
        },
      });
      const auditLogId=await appendAuditEntry({
        entityName: "INVOICE",
        entityId: created.id,
        actionType: "SUBMITTED",
        tenantId: order.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { orderId: order.id, invoiceNumber, subtotal, vatAmount, total, etaStatus: created.etaStatus },
      }, tx);
      await appendNetworkTransactionEvent(tx, {
        tenantId: order.tenantId, orderId: order.id, invoiceId: created.id,
        sourceEntityName: 'INVOICE', sourceEntityId: created.id, eventType: 'SUBMITTED',
        actorId: actor.id, actorRole: actor.platformRole, verificationMethod: 'INVOICE_SUBMISSION',
        payload: { invoiceNumber, subtotal, vatAmount, total, etaStatus: created.etaStatus }, auditLogId,
      });
      return created;
    });
    let match: { matchId: string; computation: { status: string; passed: boolean; exceptions: unknown[] } } | null = null;
    // Shadow mode only and off by default. Invoice recording is never blocked by match computation.
    if (lines.length && isInvoiceMatchShadowEnabled()) {
      try {
        match = await computeAndStoreInvoiceMatch({ invoiceId: invoice.id, tenantId: order.tenantId, orderId: order.id });
      } catch (error) {
        console.error('[invoice-match] shadow computation failed', error);
      }
    }
    return NextResponse.json({ invoice, match, matchShadowEnabled: isInvoiceMatchShadowEnabled(), outcome: { invoice: "DRAFT", eta: invoice.etaStatus } }, { status: 201 });
  } catch (error: unknown) {
    console.error("[invoice] failed to record", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "Invoice number already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "INVOICE_COULD_NOT_BE_RECORDED" }, { status: 500 });
  }
}
