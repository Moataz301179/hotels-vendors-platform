import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { propertyPlan } from "@/lib/requirements/plan";

export async function GET(_request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["ADMIN", "HOTEL"].includes(actor.platformRole)) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return Response.json({ error: "ORDER_READ_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const plan = await propertyPlan(actor, (await params).propertyId);
  return plan ? Response.json(plan, { headers: { "Cache-Control": "private, no-store" } }) :
    Response.json({ error: "PROPERTY_NOT_FOUND" }, { status: 404 });
}
