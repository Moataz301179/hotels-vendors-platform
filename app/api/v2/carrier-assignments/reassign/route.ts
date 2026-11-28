import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from "@/lib/auth/eligibility";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { reassignCarrier } from "@/lib/carriers/reassignment";

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") {
    try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === "ACTIVE_ELIGIBILITY_REQUIRED") return NextResponse.json({ error: "ACTIVE_ELIGIBILITY_REQUIRED" }, { status: 403 }); throw e; }
  }
  if (!["HOTEL", "SHIPPING", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "CARRIER_ASSIGNMENT_ROLE_REQUIRED" }, { status: 403 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:update"); } catch (error) { if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_UPDATE_PERMISSION_REQUIRED" }, { status: 403 }); throw error; }

  const body = await req.json().catch(() => null) as any;
  const orderId = typeof body?.orderId === "string" ? body.orderId : null;
  const newCarrierProfileId = typeof body?.carrierProfileId === "string" ? body.carrierProfileId : null;
  const reason = typeof body?.reason === "string" ? body.reason.slice(0, 500) : null;
  if (!orderId || !newCarrierProfileId) return NextResponse.json({ error: "orderId and carrierProfileId required" }, { status: 400 });

  const result = await reassignCarrier(prisma, {
    orderId,
    newCarrierProfileId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    reason,
    driverName: typeof body?.driverName === "string" ? body.driverName : null,
    driverPhone: typeof body?.driverPhone === "string" ? body.driverPhone : null,
    vehiclePlate: typeof body?.vehiclePlate === "string" ? body.vehiclePlate : null,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  if (result.reassigned) {
    await appendAuditEntry({
      entityName: "SHIPMENT",
      entityId: result.assignment.id,
      actionType: "CARRIER_REASSIGNED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { orderId, fromCarrierProfileId: (result as any).previous.carrierProfileId, toCarrierProfileId: result.assignment.carrierProfileId, reason },
    });
  }

  return NextResponse.json({ assignment: result.assignment, reassigned: result.reassigned });
}
