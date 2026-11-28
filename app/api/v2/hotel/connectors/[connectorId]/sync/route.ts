import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

type RouteContext = { params: Promise<{ connectorId: string }> };

export async function POST(_req: Request, { params }: RouteContext) {
  const { connectorId } = await params;
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "integration:manage");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "INTEGRATION_MANAGE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const connector = await prisma.hotelConnector.findFirst({
    where: { id: connectorId, tenantId: actor.tenantId, deletedAt: null },
  });
  if (!connector) return NextResponse.json({ error: "CONNECTOR_NOT_FOUND" }, { status: 404 });
  await appendAuditEntry({
    entityName: "HOTEL_CONNECTOR",
    entityId: connectorId,
    actionType: "UPDATED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { connectorId, status: "SYNCED_STUB", message: "Stub sync only; no real API integration" },
  });
  return NextResponse.json({ status: "SYNCED_STUB", connectorId, message: "Stub sync only; no real API integration" });
}