import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildSolverBriefs } from "@/lib/procurement/solver-surface";

/** Read-only decision briefs for the PO-journey workspace. HOTEL or ADMIN role. */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "SOLVER_ROLE_REQUIRED", detail: "Only HOTEL or ADMIN sees the decision brief." }, { status: 403 });
  }
  try {
    const surface = await buildSolverBriefs({ tenantId: actor.tenantId });
    return NextResponse.json(surface, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[solver-surface] failed:", error);
    return NextResponse.json({ error: "SOLVER_UNAVAILABLE" }, { status: 500 });
  }
}
