import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildConsolidatedReport, resolveConsolidatedScope } from "@/lib/reporting/consolidated";

/**
 * Tenant-scoped consolidated procurement & financial report.
 * Group roles (OWNER / REGIONAL_GM) and ADMIN see the whole tenant; property
 * finance roles see their own property only. Read-only.
 */
export async function GET() {
  const actor = await getActor();
  const decision = resolveConsolidatedScope(actor ? { platformRole: actor.platformRole, role: actor.role, hotelId: actor.hotelId ?? null } : null);
  if (!decision.ok) return NextResponse.json({ error: decision.error }, { status: decision.status });
  try {
    const report = await buildConsolidatedReport({ tenantId: actor!.tenantId, hotelId: decision.hotelId });
    return NextResponse.json(report, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[consolidated-report] failed:", error);
    return NextResponse.json({ error: "CONSOLIDATED_REPORT_UNAVAILABLE" }, { status: 500 });
  }
}
