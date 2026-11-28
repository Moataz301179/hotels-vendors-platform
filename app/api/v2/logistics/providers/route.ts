import { NextResponse } from "next/server";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { listProviderConnectionStatuses, resolveProviderConnection } from "@/lib/logistics/adapter";
import { EGYPT_PROVIDERS } from "@/lib/logistics/providers";
import { prisma } from "@/lib/prisma";

/**
 * Egyptian logistics provider registry with per-tenant connection status.
 * Read-only surface: raw API keys are never accepted through HTTP. The VPS
 * runtime holds provider keys as environment secrets; a tenant connection is
 * recorded as metadata only.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!["HOTEL", "SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "LOGISTICS_ROLE_REQUIRED" }, { status: 403 });
  }
  const providers = await listProviderConnectionStatuses(actor.tenantId);
  return NextResponse.json({
    providers: providers.map((provider) => ({
      id: provider.id,
      name: provider.name,
      type: provider.type,
      deliveryTypes: provider.deliveryTypes,
      coverage: provider.coverage,
      connection: provider.connection,
      guidance: provider.connection === "PENDING_CONFIG"
        ? `Secret ${provider.envKey} is pending on the runtime.`
        : provider.connection === "NOT_CONFIGURED"
          ? "Record the provider connection to begin configuration."
          : null,
    })),
  });
}

/** Record (or update) a tenant's intent to operate a provider. Metadata only. */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["SHIPPING", "ADMIN"].includes(actor.platformRole)) {
    return NextResponse.json({ error: "CARRIER_ROLE_REQUIRED" }, { status: 403 });
  }
  const body = (await req.json().catch(() => null)) as { providerId?: string; notes?: string } | null;
  const providerId = String(body?.providerId ?? "");
  if (!EGYPT_PROVIDERS.some((provider) => provider.id === providerId)) {
    return NextResponse.json({ error: "UNKNOWN_PROVIDER" }, { status: 400 });
  }

  const credential = await prisma.logisticsProviderCredential.upsert({
    where: { tenantId_providerId: { tenantId: actor.tenantId, providerId } },
    update: { notes: body?.notes ?? undefined },
    create: {
      tenantId: actor.tenantId,
      providerId,
      status: "PENDING",
      credentialsRef: `env:HV_PROVIDER_${providerId.toUpperCase()}_API_KEY`,
      connectedAt: null,
      notes: body?.notes ?? null,
      verifiedBy: actor.id,
    },
  });
  const connection = await resolveProviderConnection(actor.tenantId, providerId as "bosta");
  return NextResponse.json({
    credential: { id: credential.id, providerId: credential.providerId, status: credential.status },
    connection,
    guidance: connection === "PENDING_CONFIG"
      ? `Add the provider API key as the VPS secret HV_PROVIDER_${providerId.toUpperCase()}_API_KEY. The raw key is never stored in the database.`
      : "Adapter operational on the next booking attempt once the live contract check passes.",
  });
}
