import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { autopilotAlerts } from "@/lib/admin/autopilot";

const privateHeaders = { "Cache-Control": "private, no-store" };

/**
 * Autopilot alerts.
 *
 * Read-only: the autopilot observes and raises; it never mutates a record here.
 * Mutation belongs to the autonomy policy, which writes its own audit entry.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: privateHeaders });
  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403, headers: privateHeaders });
  }

  const result = await autopilotAlerts(actor.tenantId);
  if (!result) {
    return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403, headers: privateHeaders });
  }
  return NextResponse.json(result, { headers: privateHeaders });
}
