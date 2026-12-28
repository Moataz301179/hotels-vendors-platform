import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { PilotError } from "@/lib/pilot/access";
import { closePackQuerySchema, refreshPilotClosePack } from "@/lib/pilot/close-pack";
import { recordQueueOpen } from "@/lib/pilot/habit";

/**
 * Explicit write path for the pilot close pack: sync derived exceptions and
 * record an instrumented queue-open (only eligible hotel-side roles count).
 * The page itself is read-only; its client calls this once after mount.
 */
export async function POST(request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_READ_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const parsed = closePackQuerySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_QUERY", issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) }, { status: 400 });
  }
  try {
    const propertyId = (await params).propertyId;
    const { created } = await refreshPilotClosePack(actor, propertyId, parsed.data);
    await recordQueueOpen(actor, propertyId);
    return NextResponse.json({ synced: created }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof PilotError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    throw error;
  }
}
