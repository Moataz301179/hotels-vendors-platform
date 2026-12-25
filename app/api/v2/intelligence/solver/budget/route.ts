import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSolverBudgetBriefs } from "@/lib/procurement/solver/budget-brief";

/**
 * Solver — department budget / open-commitment / approval-threshold briefs.
 *
 * Read-only. HOTEL users see commitments scoped to their own property when a
 * hotelId is present; department budgets are tenant-level (DepartmentBudget has
 * no hotel column). ADMIN sees tenant-wide commitments. Tenant-scoped.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "SOLVER_ROLE_REQUIRED", detail: "Only HOTEL or ADMIN reads budget briefs." }, { status: 403 });
  }
  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId ?? null : null;
  try {
    const result = await buildSolverBudgetBriefs({ tenantId: actor.tenantId, hotelId });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-budget] failed:", error);
    return NextResponse.json({ error: "SOLVER_BUDGET_UNAVAILABLE" }, { status: 500 });
  }
}
