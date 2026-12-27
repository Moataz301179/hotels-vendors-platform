import { getActor } from "@/lib/v2-auth";
import { propertyPlan } from "@/lib/requirements/plan";

export async function GET(_request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["ADMIN", "HOTEL"].includes(actor.platformRole)) return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const plan = await propertyPlan(actor, (await params).propertyId);
  return plan ? Response.json(plan, { headers: { "Cache-Control": "private, no-store" } }) :
    Response.json({ error: "PROPERTY_NOT_FOUND" }, { status: 404 });
}
