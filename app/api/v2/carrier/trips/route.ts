import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }

  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "TRIP_READ_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const carrierProfile = await prisma.carrierProfile.findFirst({
    where: { tenantId: actor.tenantId, deletedAt: null },
  });
  if (!carrierProfile) {
    return NextResponse.json({ error: "CARRIER_PROFILE_REQUIRED" }, { status: 403 });
  }

  const assignments = await prisma.carrierOrderAssignment.findMany({
    where: { carrierProfileId: carrierProfile.id, deletedAt: null },
    include: {
      order: {
        select: {
          id: true, orderNumber: true, status: true, tenantId: true,
          hotel: { select: { name: true } },
          items: { select: { quantity: true, product: { select: { name: true, temperatureReq: true } } } },
          goodsReceiptNotes: { select: { id: true, status: true } },
          tripStops: { select: { id: true, stopOrder: true, stopNumber: true, estimatedArrival: true, actualArrival: true, status: true } },
        },
      },
      carrierProfile: { select: { id: true, userId: true, city: true } },
    },
    orderBy: { assignedAt: "desc" },
    take: 50,
  });

  const trips = assignments.map((a) => ({
    id: a.id,
    tripNumber: a.id,
    driverName: a.driverName ?? null,
    driverPhone: a.driverPhone ?? null,
    vehiclePlate: a.vehiclePlate ?? null,
    status: a.status,
    hub: null,
    stops: (a.order.tripStops ?? []).map(s => ({
      id: s.id,
      stopOrder: s.stopOrder ?? 0,
      status: s.status,
      eta: s.estimatedArrival ? s.estimatedArrival.toISOString() : null,
      actualArrival: s.actualArrival ? s.actualArrival.toISOString() : null,
    })),
  }));

  return NextResponse.json({ trips });
}

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const { orderId, driverName, driverPhone, vehiclePlate } = body ?? {};

  if (!orderId || typeof orderId !== "string") {
    return NextResponse.json({ error: "orderId required" }, { status: 400 });
  }

  const carrierProfile = await prisma.carrierProfile.findFirst({
    where: { tenantId: actor.tenantId, deletedAt: null },
  });
  if (!carrierProfile) {
    return NextResponse.json({ error: "CARRIER_PROFILE_REQUIRED" }, { status: 403 });
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, deletedAt: null },
    select: { id: true, status: true, tenantId: true, supplierId: true },
  });
  if (!order) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const existing = await prisma.carrierOrderAssignment.findUnique({ where: { orderId } });
  if (existing) {
    return NextResponse.json({ error: "TRIP_ALREADY_ASSIGNED" }, { status: 409 });
  }

  const assignment = await prisma.carrierOrderAssignment.create({
    data: {
      orderId,
      carrierProfileId: carrierProfile.id,
      hotelTenantId: order.tenantId,
      carrierTenantId: actor.tenantId,
      status: "ASSIGNED",
      assignedById: actor.id,
      driverName: driverName ?? null,
      driverPhone: driverPhone ?? null,
      vehiclePlate: vehiclePlate ?? null,
    },
    include: {
      order: { select: { id: true, orderNumber: true, status: true } },
    },
  });

  await appendAuditEntry({
    entityName: "SHIPMENT",
    entityId: assignment.id,
    actionType: "CREATED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { orderId, carrierProfileId: carrierProfile.id, status: "ASSIGNED" },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}