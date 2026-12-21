import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { prisma } from "@/lib/prisma";
import { publicFunderProvider, resolveFunderProviders } from "@/lib/funders/providers";

/**
 * Returns only explicitly configured provider capabilities. A provider is
 * CONNECTED only when its own API key exists in the server environment.
 * Referral-only providers are never presented as API-connected and no
 * credential or internal base URL is returned to the browser.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "SUPPLIER", "FACTORING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "FUNDING_ROLE_REQUIRED" }, { status: 403 });
  }

  const configured = await prisma.funderIntegrationConfig.findMany({
    where: { tenantId: actor.tenantId, deletedAt: null },
    select: { providerKey: true, status: true, lastVerifiedAt: true },
  }).catch(() => []);
  const configuredStatus = new Map(configured.map((row) => [row.providerKey, row]));

  const providers = resolveFunderProviders().map((provider) => {
    const local = configuredStatus.get(provider.providerKey);
    return publicFunderProvider({
      ...provider,
      status: local?.status === "DISABLED" ? "DISABLED" : provider.status,
      lastVerifiedAt: local?.lastVerifiedAt?.toISOString() ?? provider.lastVerifiedAt,
    });
  });
  const connected = providers.filter((provider) => provider.status === "CONNECTED");

  return NextResponse.json({
    connections: connected,
    providers,
    dataSharingEnabled: connected.length > 0,
    creditLine: connected.length > 0
      ? { state: "PROVIDER_SYNC_AVAILABLE", reason: "Provider credentials are configured; facility values must still come from that provider's API." }
      : { state: "UNAVAILABLE", reason: "EXTERNAL_FUNDER_PULL_REQUIRED" },
    reason: connected.length > 0
      ? "Licensed funder API capabilities are configured. HotelsVendors records provider responses; it does not underwrite, disburse or settle funds."
      : "No licensed funder API key is configured. Referral-only introductions remain manual until the provider issues credentials.",
  }, { headers: { "Cache-Control": "private, no-store" } });
}
