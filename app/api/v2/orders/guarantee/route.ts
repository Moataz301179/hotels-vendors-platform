import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { PaymentGuaranteeTransitionError, setPaymentGuarantee } from "@/lib/auth/authority-matrix";
import { managedHotelTenant } from "@/lib/admin/managed-hotel-tenants";
import { verifyGuaranteeEvidence, type GuaranteeMethod } from "@/lib/fintech/guarantee-evidence";

const allowedMethods: readonly GuaranteeMethod[] = ["FACTORING", "DEPOSIT", "SPLIT", "DIRECT"];

/**
 * Record an independently verified payment guarantee before authority approval.
 *
 * The caller can no longer assert `etaValidated` or any evidence boolean. The
 * server proves an ETA-cleared invoice for this order, checks amount/currency,
 * and requires a concrete verifier reference before the flag can be written.
 */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  // A hotel requester cannot unlock supplier fulfilment by asserting that its
  // own payment is guaranteed. This action is an auditable platform-control
  // step performed after independent verification.
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "PAYMENT_GUARANTEE_VERIFICATION_REQUIRED" }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:approve");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "PAYMENT_GUARANTEE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const body = await req.json().catch(() => null);
  if (
    typeof body?.orderId !== "string" ||
    typeof body?.tenantId !== "string" ||
    !allowedMethods.includes(body?.method) ||
    typeof body?.referenceCode !== "string"
  ) {
    return NextResponse.json(
      { error: "Hotel organization, order ID, a verified guarantee method and a verifier reference are required." },
      { status: 400 },
    );
  }
  const targetTenant = await managedHotelTenant(actor.tenantId, body.tenantId);
  if (!targetTenant) return NextResponse.json({ error: "HOTEL_TENANT_NOT_FOUND" }, { status: 404 });
  const order = await prisma.order.findFirst({ where: { id: body.orderId, tenantId: targetTenant.id, deletedAt: null }, select: { id: true, paymentGuaranteed: true, status: true } });
  if (!order) return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  if (order.paymentGuaranteed) return NextResponse.json({ orderId: order.id, paymentGuaranteed: true, alreadySet: true });
  if (order.status !== "PENDING_APPROVAL") return NextResponse.json({ error: "ORDER_NOT_PENDING_APPROVAL" }, { status: 409 });

  // Evidence is resolved entirely server-side; client-supplied booleans are ignored.
  const evidence = await verifyGuaranteeEvidence({
    orderId: order.id,
    tenantId: targetTenant.id,
    method: body.method,
    referenceCode: body.referenceCode,
  });
  if (!evidence.ok) return NextResponse.json({ error: evidence.code, message: evidence.message }, { status: 422 });

  try {
    await setPaymentGuarantee({
      orderId: order.id,
      tenantId: targetTenant.id,
      method: body.method,
      etaUuid: evidence.etaUuid,
      referenceCode: evidence.referenceCode,
      guaranteeInvoiceId: evidence.invoiceId,
      verifiedBy: actor.id,
      verifiedAt: new Date(),
    });
  } catch (error) {
    if (error instanceof PaymentGuaranteeTransitionError) return NextResponse.json({ error: "ORDER_NOT_PENDING_APPROVAL" }, { status: 409 });
    throw error;
  }
  return NextResponse.json({ orderId: order.id, paymentGuaranteed: true, method: body.method }, { status: 201 });
}
