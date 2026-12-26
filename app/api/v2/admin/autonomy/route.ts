import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { applyAutonomy, assessAutonomy } from "@/lib/admin/autonomy";

const privateHeaders = { "Cache-Control": "private, no-store" };

/**
 * Autonomy control for the administrator desk.
 *
 * GET is a dry read: exactly what the policy would do, with the rule that
 * fired for each record. POST applies only the decisions the policy allows —
 * escalations are never touched — and writes one audit entry per action.
 *
 * ADMIN-only, re-checked here rather than trusted from the client.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: privateHeaders });
  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403, headers: privateHeaders });
  }
  const assessment = await assessAutonomy(actor.tenantId);
  if (!assessment) {
    return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
  }
  return NextResponse.json(assessment, { headers: privateHeaders });
}

export async function POST() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: privateHeaders });
  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403, headers: privateHeaders });
  }
  const result = await applyAutonomy(actor.tenantId, actor.id, actor.platformRole);
  if (!result) {
    return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
  }
  return NextResponse.json(result, { headers: privateHeaders });
}
