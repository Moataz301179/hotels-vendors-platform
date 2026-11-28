import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { isInvoiceMatchShadowEnabled } from "@/lib/accounting/invoice-match-flag";
import { computeAndStoreInvoiceMatch } from "@/lib/accounting/invoice-match-db";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole === 'HOTEL' && actor.role === 'RECEIVING_CLERK') {
    return NextResponse.json({ error: 'INVOICE_ROLE_REQUIRED' }, { status: 403 });
  }
  if (!isInvoiceMatchShadowEnabled()) {
    return NextResponse.json({ error: "INVOICE_MATCH_SHADOW_DISABLED", enabled: false }, { status: 409 });
  }
  const body = await req.json().catch(() => null);
  const invoiceId = typeof body?.invoiceId === "string" ? body.invoiceId : "";
  if (!invoiceId) return NextResponse.json({ error: "invoiceId required" }, { status: 400 });
  const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, tenantId: actor.tenantId, deletedAt: null }, select: { id: true, tenantId: true, orderId: true } });
  if (!invoice) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  const result = await computeAndStoreInvoiceMatch({ invoiceId: invoice.id, tenantId: invoice.tenantId, orderId: invoice.orderId });
  return NextResponse.json({ ...result, enabled: true, mode: "SHADOW" });
}
