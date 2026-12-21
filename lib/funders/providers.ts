import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Provider-neutral licensed-funder adapter contract.
 *
 * HV never underwrites, approves, disburses or settles financing. A provider
 * implementation may be enabled only when its own issued credentials exist in
 * the server environment. Referral-only providers are represented separately
 * and never receive a fabricated API key.
 */

export type FunderCapability =
  | "REFERRAL"
  | "ELIGIBILITY"
  | "FACILITY_PULL"
  | "INVOICE_SUBMIT"
  | "STATUS_PULL"
  | "WEBHOOK"
  | "DISBURSEMENT_STATUS"
  | "SETTLEMENT_STATUS";

export type FunderProviderDefinition = {
  providerKey: string;
  displayName: string;
  adapterType: "REST_API";
  status: "CONNECTED" | "PENDING" | "REFERRAL_ONLY" | "DISABLED";
  referralOnly: boolean;
  capabilities: FunderCapability[];
  apiBaseUrl: string | null;
  webhookPath: string | null;
  credentialConfigured: boolean;
  credentialRef: string | null;
  lastVerifiedAt: string | null;
  lastError: string | null;
};

export type FunderProviderRequest = {
  path: string;
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
};

export type FunderProviderResponse = {
  providerKey: string;
  status: number;
  body: unknown;
  requestId: string | null;
};

const PROVIDER_PREFIX = "HV_FUNDER_";

function envKey(providerKey: string, suffix: string) {
  return `${PROVIDER_PREFIX}${providerKey.replace(/[^A-Za-z0-9]/g, "_").toUpperCase()}_${suffix}`;
}

function splitList(value: string | undefined): string[] {
  return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
}

/**
 * Providers are declared explicitly by `HV_FUNDER_PROVIDERS`, for example:
 * `oliv,efg_hermes`. No unlisted provider is instantiated.
 *
 * Per-provider environment:
 * - `HV_FUNDER_<KEY>_API_KEY`
 * - `HV_FUNDER_<KEY>_WEBHOOK_SECRET`
 * - `HV_FUNDER_<KEY>_BASE_URL`
 * - `HV_FUNDER_<KEY>_WEBHOOK_PATH`
 * - `HV_FUNDER_<KEY>_REFERRAL_ONLY=true|false`
 * - `HV_FUNDER_<KEY>_CAPABILITIES=ELIGIBILITY,INVOICE_SUBMIT,...`
 * - `HV_FUNDER_<KEY>_DISPLAY_NAME`
 *
 * Oliv is the deliberate exception: until Oliv issues API credentials after
 * its 3–4 verified referral onboardings, it is configured as REFERRAL_ONLY.
 */
export function resolveFunderProviders(env: NodeJS.ProcessEnv = process.env): FunderProviderDefinition[] {
  const declared = splitList(env.HV_FUNDER_PROVIDERS);
  const providers = declared.length ? declared : ["oliv"];
  return providers.map((providerKey) => {
    const normalized = providerKey.toLowerCase().replace(/[^a-z0-9_]/g, "_");
    const apiKey = env[envKey(normalized, "API_KEY")]?.trim() || "";
    const referralOnly = env[envKey(normalized, "REFERRAL_ONLY")] === "true"
      || (normalized === "oliv" && !apiKey);
    const credentialConfigured = Boolean(apiKey);
    const capabilities = splitList(env[envKey(normalized, "CAPABILITIES")]) as FunderCapability[];
    const status: FunderProviderDefinition["status"] = referralOnly
      ? "REFERRAL_ONLY"
      : credentialConfigured
        ? "CONNECTED"
        : "PENDING";
    return {
      providerKey: normalized,
      displayName: env[envKey(normalized, "DISPLAY_NAME")] || (normalized === "oliv" ? "Oliv" : normalized),
      adapterType: "REST_API",
      status,
      referralOnly,
      capabilities: referralOnly ? ["REFERRAL"] : capabilities,
      apiBaseUrl: env[envKey(normalized, "BASE_URL")] || (normalized === "oliv" ? "https://api.oliv.finance" : null),
      webhookPath: env[envKey(normalized, "WEBHOOK_PATH")] || null,
      credentialConfigured,
      credentialRef: credentialConfigured ? `env:${envKey(normalized, "API_KEY")}` : null,
      lastVerifiedAt: null,
      lastError: referralOnly ? "API credentials not issued by provider; referrals remain manual." : null,
    };
  });
}

export function publicFunderProvider(provider: FunderProviderDefinition) {
  return {
    providerKey: provider.providerKey,
    displayName: provider.displayName,
    adapterType: provider.adapterType,
    status: provider.status,
    referralOnly: provider.referralOnly,
    capabilities: provider.capabilities,
    credentialConfigured: provider.credentialConfigured,
    lastVerifiedAt: provider.lastVerifiedAt,
  };
}

export class FunderProviderClient {
  constructor(
    private readonly provider: FunderProviderDefinition,
    private readonly apiKey: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  get id() {
    return this.provider.providerKey;
  }

  get available() {
    return this.provider.status === "CONNECTED" && !this.provider.referralOnly && Boolean(this.apiKey);
  }

  async request(input: FunderProviderRequest): Promise<FunderProviderResponse> {
    if (!this.available) throw new Error("FUNDER_API_NOT_ISSUED");
    if (!this.provider.apiBaseUrl) throw new Error("FUNDER_API_URL_NOT_CONFIGURED");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), input.timeoutMs ?? 15_000);
    try {
      const response = await this.fetcher(`${this.provider.apiBaseUrl.replace(/\/$/, "")}/${input.path.replace(/^\//, "")}`, {
        method: input.method ?? "GET",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          authorization: `Bearer ${this.apiKey}`,
          ...(input.idempotencyKey ? { "idempotency-key": input.idempotencyKey } : {}),
        },
        ...(input.body === undefined ? {} : { body: JSON.stringify(input.body) }),
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(`FUNDER_PROVIDER_HTTP_${response.status}`);
      return { providerKey: this.provider.providerKey, status: response.status, body, requestId: response.headers.get("x-request-id") };
    } finally {
      clearTimeout(timer);
    }
  }
}

export function verifyFunderWebhook(provider: FunderProviderDefinition, rawBody: string, signature: string, secret: string): boolean {
  if (!provider.webhookPath || !secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const supplied = signature.replace(/^sha256=/, "");
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function funderWebhookEventId(providerKey: string, rawBody: string): string {
  return `${providerKey}:${createHash("sha256").update(rawBody).digest("hex")}`;
}
