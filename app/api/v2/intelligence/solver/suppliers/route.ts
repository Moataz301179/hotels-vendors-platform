import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSupplierPerformanceBriefs } from "@/lib/procurement/solver/supplier-performance";

/**
 * Solver — supplier performance briefs computed from the tenant's recorded
 * orders, GRNs, disputes and invoices. HOTEL actors are scoped to their own
 * property; ADMIN sees the whole tenant. Read-only, never a public rating.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "SOLVER_ROLE_REQUIRED", detail: "Only HOTEL or ADMIN reads supplier performance briefs." }, { status: 403 });
  }
  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null;
  try {
    const result = await buildSupplierPerformanceBriefs({ tenantId: actor.tenantId, hotelId });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-suppliers] failed:", error);
    return NextResponse.json({ error: "SOLVER_SUPPLIER_PERFORMANCE_UNAVAILABLE" }, { status: 500 });
  }
}
