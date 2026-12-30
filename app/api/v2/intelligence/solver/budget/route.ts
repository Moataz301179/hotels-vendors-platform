import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSolverBudgetBriefs } from "@/lib/procurement/solver/budget-brief";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";

/**
 * Solver — department budget / open-commitment / approval-threshold briefs.
 *
 * Read-only. A property-bound HOTEL actor sees commitments scoped to that
 * property; department budgets are tenant-level (DepartmentBudget has no hotel
 * column). ADMIN sees tenant-wide commitments. Tenant-scoped. A hotel role with
 * no property binding is refused unless it is an authorised multi-property role
 * (resolveSolverBriefScope).
 */
export async function GET() {
  const actor = await getActor();
  const scope = resolveSolverBriefScope(actor);
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error, detail: scope.detail }, { status: scope.status });
  }
  try {
    const result = await buildSolverBudgetBriefs({ tenantId: scope.tenantId, hotelId: scope.hotelId });
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-budget] failed:", error);
    return NextResponse.json({ error: "SOLVER_BUDGET_UNAVAILABLE" }, { status: 500 });
  }
}
