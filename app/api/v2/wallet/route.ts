import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { buildWalletSummary } from "@/lib/finance/wallet";

/** Synchronized wallet — one aggregated financial position per role. Read-only. */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL" && actor.platformRole !== "SUPPLIER") {
    return NextResponse.json({ error: "WALLET_ROLE_UNSUPPORTED" }, { status: 403 });
  }
  const wallet = await buildWalletSummary({
    tenantId: actor.tenantId,
    hotelId: actor.hotelId ?? null,
    supplierId: actor.supplierId ?? null,
    platformRole: actor.platformRole,
  });
  return NextResponse.json({ wallet });
}
