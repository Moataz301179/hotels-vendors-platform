import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export async function POST(req: Request) {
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
  const body = await req.json().catch(() => null);
  if (!body?.occupancy || typeof body?.occupancy !== "number" || typeof body?.stockDays !== "number" || typeof body?.consumption !== "number") {
    return NextResponse.json({ error: "occupancy, stockDays, and consumption required" }, { status: 400 });
  }
  await appendAuditEntry({
    entityName: "HOTEL_EINVOICE_IMPORT",
    entityId: `${actor.id}-manual-${Date.now()}`,
    actionType: "CREATED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { occupancy: body.occupancy, stockDays: body.stockDays, consumption: body.consumption, status: "MANUAL_STUB", message: "Manual entry recorded; stub import only. No real integration yet." },
  });
  return NextResponse.json({ status: "MANUAL_STUB", occupancy: body.occupancy, stockDays: body.stockDays, consumption: body.consumption, message: "Manual entry recorded; stub import only. No real integration yet." });
}