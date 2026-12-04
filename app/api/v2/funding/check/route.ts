import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "FACTORING" || !actor.factoringCompanyId) {
    return NextResponse.json({ error: "AUTHORIZED_FUNDER_REQUIRED" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const requestId = searchParams.get("requestId");
  if (!requestId) return NextResponse.json({ error: "requestId required" }, { status: 400 });

  // Funder checks a specific factoring request for evaluation (read-only)
  const factoringRequest = await prisma.factoringRequest.findFirst({
    where: { id: requestId, factoringCompanyId: actor.factoringCompanyId, deletedAt: null },
    include: {
      invoice: {
        select: {
          id: true,
          total: true,
          etaStatus: true,
          etaUuid: true,
          hotelId: true,
          hotel: { select: { id: true, name: true, tenantId: true } },
          order: {
            select: {
              id: true,
              status: true,
              paymentGuaranteed: true,
              goodsReceiptNotes: { select: { id: true, status: true } },
              items: { select: { unitPrice: true, creditPrice: true, cashPrice: true, supplierConfirmedConversion: true } },
            },
          },
        },
      },
    },
  });

  if (!factoringRequest) return NextResponse.json({ error: "FUNDING_REFERRAL_NOT_FOUND" }, { status: 404 });

  const invoice = factoringRequest.invoice;
  if (!invoice) return NextResponse.json({ error: "FUNDING_REFERRAL_NOT_FOUND" }, { status: 404 });
  const orderItem = invoice.order.items[0];

  // Compute evaluation summary (read-only, no state change)
  const evaluation = {
    requestId: factoringRequest.id,
    status: factoringRequest.status,
    requestedAmount: factoringRequest.requestedAmount,
    resolvedCashEquivalent: factoringRequest.resolvedCashEquivalent,
    resolvedBufferBps: factoringRequest.resolvedBufferBps,
    convertedToCash: factoringRequest.convertedToCash,
    invoiceTotal: invoice.total,
    invoiceStatus: invoice.etaStatus,
    hotelName: invoice.hotel.name,
    hotelId: invoice.hotelId,
    orderStatus: invoice.order.status,
    paymentGuaranteed: invoice.order.paymentGuaranteed,
    goodsReceiptStatus: invoice.order.goodsReceiptNotes.map((g: { status: string }) => g.status),
    hasCreditPrice: orderItem?.creditPrice != null,
    hasCashPrice: orderItem?.cashPrice != null,
    creditPrice: orderItem?.creditPrice != null ? Number(orderItem.creditPrice) : null,
    cashPrice: orderItem?.cashPrice != null ? Number(orderItem.cashPrice) : null,
    requestedAt: factoringRequest.requestedAt,
    externalReference: (() => {
      if (!factoringRequest.partnerResponse) return null;
      try {
        const parsed = JSON.parse(factoringRequest.partnerResponse) as { externalReference?: unknown };
        return typeof parsed.externalReference === "string" ? parsed.externalReference : null;
      } catch {
        return null;
      }
    })(),
  };

  return NextResponse.json({ evaluation, message: "Funder check complete. Read-only evaluation. No state change performed." });
}