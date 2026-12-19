import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { listSwitchableProperties } from "@/lib/hotel/properties";

/** Read-only list of the properties the authenticated actor may act on. */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try {
    const context = await listSwitchableProperties({
      platformRole: actor.platformRole, hotelId: actor.hotelId, tenantId: actor.tenantId,
      supplierId: actor.supplierId ?? null, factoringCompanyId: actor.factoringCompanyId ?? null,
    });
    return NextResponse.json(context, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[properties] listSwitchableProperties failed:", error);
    return NextResponse.json({ error: "PROPERTIES_UNAVAILABLE" }, { status: 500 });
  }
}
