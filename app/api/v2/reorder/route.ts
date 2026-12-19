import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildReorderSurface, FORECAST_HORIZON_DAYS } from "@/lib/ai/reorder-surface";

/**
 * Reorder surface — the same projection the dashboard's HOTEL panel consumes,
 * callable directly so a supplier (scoped to its own supplierId) can also see
 * what its own inventory implies.
 */

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole === "HOTEL") {
    try {
      const surface = await buildReorderSurface({ tenantId: actor.tenantId });
      return NextResponse.json(surface, { headers: { "Cache-Control": "private, no-store" } });
    } catch {
      return NextResponse.json({ error: "REORDER_SURFACE_UNAVAILABLE" }, { status: 500 });
    }
  }
  if (actor.platformRole === "SUPPLIER") {
    if (!actor.supplierId) return NextResponse.json({ error: "VERIFIED_SUPPLIER_CONTEXT_REQUIRED" }, { status: 403 });
    try {
      const surface = await buildReorderSurface({ tenantId: actor.tenantId, supplierId: actor.supplierId });
      return NextResponse.json(surface, { headers: { "Cache-Control": "private, no-store" } });
    } catch {
      return NextResponse.json({ error: "REORDER_SURFACE_UNAVAILABLE" }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "REORDER_ROLE_REQUIRED", detail: "Only a HOTEL or a verified SUPPLIER sees a reorder surface." }, { status: 403 });
}

/** Expose the fixed horizon for the API consumer contract. */
export async function OPTIONS() {
  return NextResponse.json({ horizonDays: FORECAST_HORIZON_DAYS });
}
