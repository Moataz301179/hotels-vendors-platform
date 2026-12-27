import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { recordPropertySense, SenseError, senseInputSchema } from "@/lib/requirements/sense";

/**
 * Act 2 — record the inputs the requirement plan reads: occupancy or guests,
 * per-product norms, opening stock and the period budget. Tenant and property
 * scope come from the session actor; the body never names a tenant or hotel.
 */
export async function POST(request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const parsed = senseInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({
      error: "INVALID_SENSE_INPUT",
      issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    }, { status: 400 });
  }

  try {
    const result = await recordPropertySense(actor, (await params).propertyId, parsed.data);
    return NextResponse.json(result, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof SenseError) return NextResponse.json({ error: error.code, message: error.message }, { status: error.status });
    throw error;
  }
}
