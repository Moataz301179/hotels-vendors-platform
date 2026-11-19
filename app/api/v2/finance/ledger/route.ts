import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { getLedgerSummary } from "@/lib/accounting/ledger-summary";

/**
 * Finance ledger summary — per-tenant, per-hotel.
 * Shows:
 *   - Per-account figures (by CoaAccountType and by code)
 *   - Totals: purchases, interest, HV charges, funder principal
 *   - Category breakdown (Inventory Food/Beverage/Housekeeping/Engineering)
 *   - Total purchases (Invoice totals)
 *   - Interest (InterestAccrual)
 *   - HV charges (AP_HV_FEE / AR_HV_FEE)
 *
 * HOTEL sees only its own property. ADMIN sees every hotel in its tenant.
 * FACTORING sees only what it is entitled to (its own factoring requests).
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const hotelId = actor.platformRole === "HOTEL" ? actor.hotelId : null;

  try {
    const summary = await getLedgerSummary({
      tenantId: actor.tenantId,
      hotelId,
    });
    return NextResponse.json(summary);
  } catch (error) {
    const cause = error instanceof Error ? error.message : "UNKNOWN";
    if (cause === "HOTEL_NOT_FOUND") return NextResponse.json({ error: "HOTEL_NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ error: "LEDGER_UNAVAILABLE" }, { status: 500 });
  }
}