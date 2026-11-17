import { prisma } from "@/lib/prisma";
import { EGYPT_PROVIDERS, getProvider, type ProviderConfig, type ProviderId } from "@/lib/logistics/providers";

/**
 * Egyptian carrier adapter layer.
 *
 * Two carrier classes coexist:
 *  1. Platform carrier organizations (CarrierProfile / carrierOrderAssignment) —
 *     Egyptian carriers working on the portal: accept assignments, run
 *     milestones, record proof of delivery. No external API required.
 *  2. External courier APIs (Bosta, Mylerz, Aramex, … Egypt registry) —
 *     operational ONLY when the tenant has a configured, verified credential
 *     for that provider. Until then every adapter call refuses honestly.
 *       — the same discipline the funders integration uses.
 */

export type ProviderConnectionStatus = "CONNECTED" | "PENDING_CONFIG" | "NOT_CONFIGURED" | "DISABLED";

export interface CarrierAdapter {
  id: ProviderId;
  /** Create a consignment at the provider; returns the provider waybill/tracking id. */
  createConsignment(shipmentRef: {
    corridor: string;
    originHub: string;
    destinationHub: string;
    dispatchDate: Date | null;
    estimatedArrival: Date | null;
    totalWeightKg: number | null;
    codAmount?: number | null;
  }): Promise<{ trackingId: string; labelUrl: string | null }>;
  /** Poll provider tracking; returns normalized milestone history. */
  getTracking(trackingId: string): Promise<Array<{ at: Date; state: string; note: string | null }>>;
}

export class ProviderNotConnectedError extends Error {
  constructor(public readonly providerId: ProviderId) {
    super(`PROVIDER_NOT_CONNECTED: ${providerId}`);
  }
}

/**
 * The raw API key never enters the database. The VPS runtime holds it as an
 * environment secret; the tenant record stores only a non-secret reference
 * and the operational status, mirroring HotelConnector.credentialsRef.
 */
export function apiKeyEnvName(providerId: ProviderId): string {
  return `HV_PROVIDER_${providerId.replace(/[^a-z0-9]/gi, "_").toUpperCase()}_API_KEY`;
}

export function apiKeyEnvPresent(providerId: ProviderId): boolean {
  return Boolean(process.env[apiKeyEnvName(providerId)]);
}

export async function resolveProviderConnection(tenantId: string, providerId: ProviderId): Promise<ProviderConnectionStatus> {
  const provider = getProvider(providerId);
  if (!provider) throw new Error(`UNKNOWN_PROVIDER: ${providerId}`);
  const credential = await prisma.logisticsProviderCredential.findUnique({
    where: { tenantId_providerId: { tenantId, providerId } },
  });
  if (!credential || credential.deletedAt) return "NOT_CONFIGURED";
  if (credential.status === "DISABLED") return "DISABLED";
  if (!apiKeyEnvPresent(providerId)) return "PENDING_CONFIG";
  // A PENDING record becomes operational the moment its VPS secret appears.
  return credential.status === "CONNECTED" ? "CONNECTED" : "PENDING_CONFIG";
}

export async function listProviderConnectionStatuses(tenantId: string): Promise<Array<ProviderConfig & { connection: ProviderConnectionStatus; envKey: string }>> {
  return Promise.all(EGYPT_PROVIDERS.map(async (provider) => ({
    ...provider,
    connection: await resolveProviderConnection(tenantId, provider.id).catch(() => "NOT_CONFIGURED" as const),
    envKey: apiKeyEnvName(provider.id),
  })));
}

/**
 * Reference adapter for Bosta's public API shape. Guarded by the connection
 * gate — it can never run with an unconfigured provider, so a missing key can
 * never be sent cross-tenant.
 */
export function bostaAdapter(_apiKey: string): CarrierAdapter {
  return {
    id: "bosta",
    async createConsignment(shipmentRef) {
      const response = await fetch("https://api.bosta.co/v2/deliveries", {
        method: "POST",
        headers: { "Authorization": _apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          type: 10, // SEND
          specs: { packageType: "PARCEL", size: shipmentRef.totalWeightKg && shipmentRef.totalWeightKg > 20 ? "BIG" : "SMALL" },
          notes: `${shipmentRef.corridor}: ${shipmentRef.originHub} → ${shipmentRef.destinationHub}`,
          scheduledDate: shipmentRef.estimatedArrival?.toISOString().slice(0, 10),
        }),
      });
      if (!response.ok) throw new Error(`BOSTA_CREATE_FAILED_${response.status}`);
      const payload = (await response.json()) as { trackingNumber?: string; labelUrl?: string };
      if (!payload.trackingNumber) throw new Error("BOSTA_RESPONSE_MISSING_TRACKING");
      return { trackingId: payload.trackingNumber, labelUrl: payload.labelUrl ?? null };
    },
    async getTracking(trackingId) {
      const response = await fetch(`https://api.bosta.co/v2/deliveries/${encodeURIComponent(trackingId)}`, {
        headers: { "Authorization": _apiKey },
      });
      if (!response.ok) throw new Error(`BOSTA_TRACKING_FAILED_${response.status}`);
      const payload = (await response.json()) as { history?: Array<{ state?: string; createdAt?: string; comment?: string }> };
      return (payload.history ?? []).map((entry) => ({
        at: entry.createdAt ? new Date(entry.createdAt) : new Date(),
        state: String(entry.state ?? "UNKNOWN"),
        note: entry.comment ?? null,
      }));
    },
  };
}

/**
 * Returns a live adapter only when the provider is genuinely connected for the
 * tenant; refuses with ProviderNotConnectedError otherwise. This is the single
 * call site any future booking feature may use.
 */
export async function requireConnectedAdapter(tenantId: string, providerId: ProviderId): Promise<CarrierAdapter> {
  const connection = await resolveProviderConnection(tenantId, providerId);
  if (connection !== "CONNECTED" || !apiKeyEnvPresent(providerId)) throw new ProviderNotConnectedError(providerId);
  switch (providerId) {
    case "bosta":
      return bostaAdapter(process.env[apiKeyEnvName(providerId)]!);
    default:
      // Mylerz, 1Trolley, R2S, Sprint, Naqla, Aramex: adapter implementations
      // land as each provider's contract is verified against their docs.
      throw new Error(`ADAPTER_NOT_IMPLEMENTED: ${providerId}`);
  }
}
