import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSupplierPerformanceBriefs } from "@/lib/procurement/solver/supplier-performance";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";

/**
 * Solver — supplier performance briefs computed from the tenant's recorded
 * orders, GRNs, disputes and invoices. A property-bound HOTEL actor is scoped
 * to that property; an ADMIN sees the whole tenant. Read-only, never a public
 * rating. A hotel role with no property binding is refused unless it is an
 * authorised multi-property role (resolveSolverBriefScope).
 */
export async function GET() {
  const actor = await getActor();
  const scope = resolveSolverBriefScope(actor);
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error, detail: scope.detail }, { status: scope.status });
  }
  try {
    const result = await buildSupplierPerformanceBriefs({ tenantId: scope.tenantId, hotelId: scope.hotelId });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-suppliers] failed:", error);
    return NextResponse.json({ error: "SOLVER_SUPPLIER_PERFORMANCE_UNAVAILABLE" }, { status: 500 });
  }
}
