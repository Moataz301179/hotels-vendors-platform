import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { reconcileTenantCreditLedgers, getHotelCreditLedgerSummary } from "@/lib/finance/credit-ledger";

/**
 * Credit ledger reconciliation report (read-only; mutates nothing).
 * HOTEL: sees only its own hotel. ADMIN: sees every active hotel in its tenant.
 */
export async function GET() {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  try {
    if (user.platformRole === "HOTEL") {
      if (!user.hotelId) return NextResponse.json({ entries: [], note: "Your account is not tied to a specific property yet." });
      return NextResponse.json({ entries: [await getHotelCreditLedgerSummary(user.hotelId)] });
    }
    if (user.platformRole === "ADMIN") {
      return NextResponse.json({ entries: await reconcileTenantCreditLedgers(user.tenantId) });
    }
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  } catch (error) {
    const cause = error instanceof Error ? error.message : "UNKNOWN";
    if (cause === "HOTEL_NOT_FOUND") return NextResponse.json({ error: "HOTEL_NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ error: "RECONCILIATION_UNAVAILABLE" }, { status: 500 });
  }
}
