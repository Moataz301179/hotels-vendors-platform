import { describe, expect, it, vi } from "vitest";
import { FunderProviderClient, funderWebhookEventId, publicFunderProvider, resolveFunderProviders, verifyFunderWebhook } from "@/lib/funders/providers";

describe("provider-neutral licensed-funder adapters", () => {
  it("keeps Oliv referral-only until Oliv issues an API key", () => {
    const [oliv] = resolveFunderProviders({ HV_FUNDER_PROVIDERS: "oliv", HV_FUNDER_OLIV_REFERRAL_ONLY: "true" });
    expect(oliv).toMatchObject({ providerKey: "oliv", status: "REFERRAL_ONLY", referralOnly: true, capabilities: ["REFERRAL"] });
    expect(oliv.credentialConfigured).toBe(false);
  });

  it("enables a second funder from its own issued credentials without an Oliv dependency", async () => {
    const env = {
      HV_FUNDER_PROVIDERS: "oliv,efg_hermes",
      HV_FUNDER_OLIV_REFERRAL_ONLY: "true",
      HV_FUNDER_EFG_HERMES_API_KEY: "efg-test-key",
      HV_FUNDER_EFG_HERMES_BASE_URL: "https://funder.example.test",
      HV_FUNDER_EFG_HERMES_CAPABILITIES: "ELIGIBILITY,INVOICE_SUBMIT,STATUS_PULL,WEBHOOK",
      HV_FUNDER_EFG_HERMES_WEBHOOK_PATH: "/webhooks/efg",
    };
    const providers = resolveFunderProviders(env);
    const efg = providers.find((provider) => provider.providerKey === "efg_hermes")!;
    expect(efg).toMatchObject({ status: "CONNECTED", referralOnly: false, credentialConfigured: true });
    expect(publicFunderProvider(efg)).not.toHaveProperty("credentialRef");
    expect(publicFunderProvider(efg)).not.toHaveProperty("apiBaseUrl");

    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "x-request-id": "req-1" } }));
    const client = new FunderProviderClient(efg, "efg-test-key", fetcher as typeof fetch);
    await expect(client.request({ path: "/v1/eligibility", method: "POST", body: { amount: 10 } })).resolves.toMatchObject({ providerKey: "efg_hermes", status: 200, requestId: "req-1" });
    expect(fetcher.mock.calls[0][1].headers.authorization).toBe("Bearer efg-test-key");
  });

  it("fails closed when a referral-only provider is asked to make an API call", async () => {
    const [oliv] = resolveFunderProviders({ HV_FUNDER_PROVIDERS: "oliv" });
    await expect(new FunderProviderClient(oliv, "", vi.fn() as typeof fetch).request({ path: "/v1/status" })).rejects.toThrow("FUNDER_API_NOT_ISSUED");
  });

  it("verifies webhook signatures and derives idempotent event ids", async () => {
    const [efg] = resolveFunderProviders({ HV_FUNDER_PROVIDERS: "efg", HV_FUNDER_EFG_API_KEY: "key", HV_FUNDER_EFG_WEBHOOK_PATH: "/webhooks/efg" });
    const raw = JSON.stringify({ event: "funding.settled", id: "evt-1" });
    const crypto = await import("node:crypto");
    const signature = crypto.createHmac("sha256", "secret").update(raw).digest("hex");
    expect(verifyFunderWebhook(efg, raw, signature, "secret")).toBe(true);
    expect(verifyFunderWebhook(efg, raw, "bad", "secret")).toBe(false);
    expect(funderWebhookEventId("efg", raw)).toBe(funderWebhookEventId("efg", raw));
    expect(funderWebhookEventId("efg", raw)).not.toBe(funderWebhookEventId("other", raw));
  });
});
