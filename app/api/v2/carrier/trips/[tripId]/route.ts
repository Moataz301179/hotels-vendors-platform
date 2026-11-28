import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

type StatusEdge = "IN_TRANSIT" | "DELIVERED";
const allowedTransitions: Record<string, StatusEdge[]> = {
  ASSIGNED: ["IN_TRANSIT"],
  IN_TRANSIT: ["DELIVERED"],
};

function iso(d: Date) { return d.toISOString(); }

export async function PATCH(req: Request, context: { params: Promise<{ tripId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:update");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "TRIP_UPDATE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const { tripId } = await context.params;
  const body = await req.json().catch(() => null) as {
    status?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    temperatureC?: unknown;
    gpsAccuracy?: unknown;
    scannedBarcode?: unknown;
    evidenceNote?: unknown;
  };

  const assignment = await prisma.carrierOrderAssignment.findFirst({
    where: { id: tripId, carrierTenantId: actor.tenantId, deletedAt: null },
    include: { order: { select: { id: true, orderNumber: true, status: true, items: { where: { deletedAt: null }, select: { product: { select: { name: true, temperatureReq: true } } } } } } },
  });
  if (!assignment) return NextResponse.json({ error: "TRIP_NOT_FOUND" }, { status: 404 });

  const status = typeof body?.status === "string" ? body.status.toUpperCase() : null;
  if (status && !allowedTransitions[assignment.status]?.includes(status as StatusEdge)) {
    return NextResponse.json({ error: "INVALID_TRIP_TRANSITION", from: assignment.status, to: status }, { status: 409 });
  }

  const now = new Date();
  const gpsPoint = typeof body.latitude === "number" && typeof body.longitude === "number"
    ? { latitude: body.latitude, longitude: body.longitude, accuracy: typeof body.gpsAccuracy === "number" ? body.gpsAccuracy : null, recordedAt: now }
    : null;
  const temperature = typeof body.temperatureC === "number" ? body.temperatureC : null;

  const evidence: Record<string, unknown> = {};
  if (gpsPoint) evidence.gps = gpsPoint;
  if (temperature != null) evidence.temperature = { celsius: temperature, recordedAt: now };
  if (typeof body.scannedBarcode === "string" && body.scannedBarcode.length) evidence.scannedBarcode = body.scannedBarcode.trim();
  if (typeof body.evidenceNote === "string" && body.evidenceNote.length) evidence.note = body.evidenceNote.trim();

  const updated = await prisma.carrierOrderAssignment.update({
    where: { id: tripId },
    data: {
      ...(status ? { status, respondedAt: now } : {}),
      ...(status === "DELIVERED" ? { deliveredAt: now } : {}),
      ...(Object.keys(evidence).length ? { deliveryEvidence: evidence as object } : {}),
    },
  });

  await appendAuditEntry({
    entityName: "SHIPMENT",
    entityId: tripId,
    actionType: status ? `TRIP_${status}` : "TRIP_SENSE",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { tripId, status, gps: gpsPoint, temperature, scannedBarcode: body.scannedBarcode ?? null },
  });

  return NextResponse.json({ updated: { id: updated.id, status: updated.status, deliveredAt: updated.deliveredAt, deliveryEvidence: updated.deliveryEvidence } });
}

export async function GET(req: Request, context: { params: Promise<{ tripId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }

  const { tripId } = await context.params;
  const assignment = await prisma.carrierOrderAssignment.findFirst({
    where: { id: tripId, carrierTenantId: actor.tenantId, deletedAt: null },
    include: {
      order: { select: { id: true, orderNumber: true, status: true, estimatedDelivery: true, items: { select: { product: { select: { name: true, temperatureReq: true } } } } } },
      carrierProfile: { select: { temperatureControlled: true } },
    },
  });
  if (!assignment) return NextResponse.json({ error: "TRIP_NOT_FOUND" }, { status: 404 });

  return NextResponse.json({
    tripId: assignment.id,
    orderNumber: assignment.order.orderNumber,
    status: assignment.status,
    driverName: assignment.driverName,
    driverPhone: assignment.driverPhone,
    vehiclePlate: assignment.vehiclePlate,
    deliveredAt: assignment.deliveredAt ? iso(assignment.deliveredAt) : null,
    temperatureControlled: assignment.carrierProfile.temperatureControlled,
    items: assignment.order.items.map(i => ({ temperatureReq: i.product.temperatureReq })),
    deliveryEvidence: assignment.deliveryEvidence,
  });
}