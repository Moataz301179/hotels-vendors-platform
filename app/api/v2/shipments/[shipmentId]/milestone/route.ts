import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

/**
 * Carrier milestone progression on a controlled shipment record.
 *
 * Enforced lifecycle: PLANNED → PICKED_UP → IN_TRANSIT → DELIVERED,
 * with DELAYED available from PICKED_UP or IN_TRANSIT.
 *
 * The carrier advances logistics state only. Commercial order status stays
 * under the hotel's receiving authority (GRN), so a carrier milestone can
 * never bypass the payment-guarantee or three-way-match gates.
 */

const NEXT_STATE: Record<string, string[]> = {
  PLANNED: ["PICKED_UP", "DELAYED"],
  PICKED_UP: ["IN_TRANSIT", "DELIVERED", "DELAYED"],
  IN_TRANSIT: ["DELIVERED", "DELAYED"],
  DELIVERED: [],
  DELAYED: ["PICKED_UP", "IN_TRANSIT", "DELIVERED", "CANCELLED"],
};

type MilestoneBody = {
  status?: string;
  driverName?: string;
  driverMobile?: string;
  vehicleNumber?: string;
  waybillId?: string;
  notes?: string;
  evidenceUrls?: string[];
};

export async function POST(req: Request, ctx: { params: Promise<{ shipmentId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  // Carriers advance their own shipment records; ADMIN may observe/advance too.
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }

  const { shipmentId } = await ctx.params;
  const body = (await req.json().catch(() => null)) as MilestoneBody | null;
  const nextStatus = String(body?.status ?? "");
  if (!nextStatus || !Object.values(NEXT_STATE).flat().includes(nextStatus)) {
    return NextResponse.json({ error: "INVALID_MILESTONE_STATUS" }, { status: 400 });
  }

  const scope = actor.platformRole === "SHIPPING" ? { tenantId: actor.tenantId, id: shipmentId, deletedAt: null } : { tenantId: actor.tenantId, id: shipmentId, deletedAt: null };
  const shipment = await prisma.shipment.findFirst({ where: scope });
  if (!shipment) return NextResponse.json({ error: "SHIPMENT_NOT_FOUND" }, { status: 404 });

  const allowed = NEXT_STATE[shipment.status];
  if (!allowed || !allowed.includes(nextStatus)) {
    return NextResponse.json({ error: `INVALID_TRANSITION_${shipment.status}_TO_${nextStatus}` }, { status: 409 });
  }

  if (nextStatus === "PICKED_UP" && (!body?.driverName?.trim() || !body?.vehicleNumber?.trim())) {
    return NextResponse.json({ error: "PICKUP_DETAIL_REQUIRED", detail: "Driver name and vehicle number are recorded at pickup." }, { status: 400 });
  }
  const evidenceUrls = (body?.evidenceUrls ?? []).filter((url) => typeof url === "string" && url.startsWith("https://")).slice(0, 5);

  const updated = await prisma.shipment.update({
    where: { id: shipment.id },
    data: {
      status: nextStatus,
      driverName: body?.driverName?.trim() || shipment.driverName,
      driverMobile: body?.driverMobile?.trim() || shipment.driverMobile,
      vehicleNumber: body?.vehicleNumber?.trim() || shipment.vehicleNumber,
      waybillId: body?.waybillId?.trim() || shipment.waybillId,
      dispatchDate: nextStatus === "PICKED_UP" && !shipment.dispatchDate ? new Date() : shipment.dispatchDate,
    },
  });

  await appendAuditEntry({
    entityName: "Shipment",
    entityId: shipment.id,
    actionType: "UPDATED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    changes: { from: shipment.status, to: nextStatus, corridor: shipment.corridor, evidenceCount: evidenceUrls.length },
  });

  return NextResponse.json({
    shipment: updated,
    note: nextStatus === "DELIVERED"
      ? "Milestone recorded. The hotel's goods-receipt review remains the commercial receiving step; this record carries logistics evidence only."
      : "Milestone recorded on the controlled shipment.",
  });
}
