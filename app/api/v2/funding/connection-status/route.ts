import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";
import { getOlivConnectionStatus } from "@/lib/funding/funder-connection";

/**
 * Server-only funder connection status. No secrets, no raw credentials, no
 * funder credential values. Exposes only whether the embedded integration is
 * ready once credentials are provisioned.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "SUPPLIER", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "FUNDING_ROLE_REQUIRED" }, { status: 403 });
  }

  const verifiedOnboardings = await prisma.funderReadinessCheck.count({
    where: { tenantId: actor.tenantId, deletedAt: null, verifiedOnboardingAt: { not: null } },
  });
  const status = getOlivConnectionStatus(verifiedOnboardings);

  return NextResponse.json({
    status,
    // Name is internal operational metadata for admins; no credential/token.
    providerName: "Oliv",
    mode: status.liveApiReady ? "LIVE_READY" : status.configured ? "CONFIGURED_PENDING_GATE_OR_MOCK" : "REFERRAL_ONLY",
  }, { headers: { "Cache-Control": "private, no-store" } });
}
