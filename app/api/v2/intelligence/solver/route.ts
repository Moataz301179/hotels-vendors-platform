import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSolverBriefs } from "@/lib/procurement/solver-surface";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";

/**
 * Read-only decision briefs for the PO-journey workspace.
 *
 * HOTEL or ADMIN role, property-scoped: a property-bound HOTEL actor only
 * receives briefs built from that property's orders, wastage entries, funder
 * assignments and related unpriced products.
 */
export async function GET() {
  const actor = await getActor();
  const scope = resolveSolverBriefScope(actor);
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error, detail: scope.detail }, { status: scope.status });
  }
  try {
    const surface = await buildSolverBriefs({ tenantId: scope.tenantId, hotelId: scope.hotelId });
    return NextResponse.json(surface, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-surface] failed:", error);
    return NextResponse.json({ error: "SOLVER_UNAVAILABLE" }, { status: 500 });
  }
}
