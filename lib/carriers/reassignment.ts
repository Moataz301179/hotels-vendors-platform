import { emitCarrierAssigned, emitCarrierReassigned } from "@/lib/events/workflow-hooks";

type Db = any;
export type ReassignInput = {
  orderId: string;
  newCarrierProfileId: string;
  actorId: string;
  actorRole: string;
  reason?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  vehiclePlate?: string | null;
};

export async function reassignCarrier(db: Db, input: ReassignInput) {
  const run = async (tx: Db) => {
    const order = await tx.order.findFirst({ where: { id: input.orderId, deletedAt: null }, select: { id: true, tenantId: true, status: true } });
    if (!order) return { ok: false as const, status: 404, error: "ORDER_NOT_FOUND" };
    const nextCarrier = await tx.carrierProfile.findFirst({ where: { id: input.newCarrierProfileId, deletedAt: null }, select: { id: true, tenantId: true, status: true } });
    if (!nextCarrier) return { ok: false as const, status: 404, error: "CARRIER_NOT_FOUND" };
    const current = await tx.carrierOrderAssignment.findFirst({ where: { orderId: input.orderId, deletedAt: null } });
    if (!current) return { ok: false as const, status: 404, error: "ASSIGNMENT_NOT_FOUND" };
    if (current.carrierProfileId === input.newCarrierProfileId) {
      return { ok: true as const, reassigned: false, assignment: current };
    }
    // Receipt safety: delivered assignments remain delivered; reassignment records history and updates carrier identity only.
    // In-transit stays in-transit to avoid blocking delivery milestones/receipt workflows.
    const nextStatus = current.status === "DELIVERED" ? "DELIVERED" : current.status === "IN_TRANSIT" ? "IN_TRANSIT" : "ASSIGNED";
    const assignment = await tx.carrierOrderAssignment.update({
      where: { id: current.id },
      data: {
        carrierProfileId: nextCarrier.id,
        carrierTenantId: nextCarrier.tenantId,
        status: nextStatus,
        assignedById: input.actorId,
        assignedAt: new Date(),
        respondedAt: null,
        driverName: input.driverName ?? current.driverName,
        driverPhone: input.driverPhone ?? current.driverPhone,
        vehiclePlate: input.vehiclePlate ?? current.vehiclePlate,
      },
    });
    await tx.carrierAssignmentHistory.create({
      data: {
        orderId: input.orderId,
        assignmentId: current.id,
        hotelTenantId: order.tenantId,
        fromCarrierProfileId: current.carrierProfileId,
        toCarrierProfileId: nextCarrier.id,
        fromCarrierTenantId: current.carrierTenantId,
        toCarrierTenantId: nextCarrier.tenantId,
        actorId: input.actorId,
        actorRole: input.actorRole,
        reason: input.reason ?? null,
        previousStatus: current.status,
        nextStatus,
      },
    });
    return { ok: true as const, reassigned: true, assignment, order, nextCarrier, previous: current };
  };

  const result = typeof db.$transaction === "function" ? await db.$transaction(run) : await run(db);
  if (!result.ok || !result.reassigned) return result;
  try {
    await emitCarrierReassigned(db, { orderId: input.orderId, carrierOrgId: result.nextCarrier.tenantId, actorRole: input.actorRole });
  } catch (e) {
    console.error("[contract-events] carrier.reassigned failed", e);
  }
  return result;
}
