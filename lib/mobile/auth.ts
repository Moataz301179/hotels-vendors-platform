import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { isHovinPlatformRole } from "@/lib/auth/role-policy";

/**
 * Shared HOVIN mobile route auth gate.
 *
 * HOVIN is limited to HOTEL, SUPPLIER and ADMIN platform roles. Carriers and
 * funders remain on the HOTELSVENDORS web workspace. The gate runs after
 * authentication resolution so it never hides a missing session, and it
 * rejects forbidden platform roles before any phone workspace/DB work.
 */
export async function requireHovinActor() {
  const actor = await getActor();
  if (!actor) {
    return { response: NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 }) } as const;
  }
  if (!isHovinPlatformRole(actor.platformRole)) {
    const webDesk = actor.platformRole === "SHIPPING" ? "/carrier" : actor.platformRole === "FACTORING" ? "/funding" : "/dashboard";
    return {
      response: NextResponse.json(
        { error: "HOVIN_ROLE_NOT_ALLOWED", platformRole: actor.platformRole, webDesk },
        { status: 403 },
      ),
    } as const;
  }
  return { actor } as const;
}
