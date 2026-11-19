import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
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
  if (!body?.filename || typeof body?.filename !== "string") {
    return NextResponse.json({ error: "filename required" }, { status: 400 });
  }
  await appendAuditEntry({
    entityName: "HOTEL_EINVOICE_IMPORT",
    entityId: body.filename,
    actionType: "SUBMITTED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { filename: body.filename, status: "QUEUED_STUB", message: "Excel import queued; stub import only. Human confirmation required." },
  });
  return NextResponse.json({ status: "QUEUED_STUB", filename: body.filename, message: "Excel import queued; stub import only. Human confirmation required." });
}