import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ credentialFindUnique: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { logisticsProviderCredential: { findUnique: m.credentialFindUnique } } }));

import { ProviderNotConnectedError, requireConnectedAdapter, resolveProviderConnection, apiKeyEnvName, type ProviderId } from "@/lib/logistics/adapter";

describe("Egyptian carrier adapters", () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    vi.resetAllMocks();
  });
  afterEach(() => { process.env = { ...envBackup }; });

  it("resolves NOT_CONFIGURED when the tenant has no provider connection record", async () => {
    m.credentialFindUnique.mockResolvedValue(null);
    expect(await resolveProviderConnection("tenant-1", "bosta")).toBe("NOT_CONFIGURED");
  });

  it("resolves PENDING_CONFIG when the runtime secret is missing", async () => {
    m.credentialFindUnique.mockResolvedValue({ status: "PENDING", deletedAt: null });
    delete process.env.HV_PROVIDER_BOSTA_API_KEY;
    expect(await resolveProviderConnection("tenant-1", "bosta")).toBe("PENDING_CONFIG");
  });

  it("resolves CONNECTED only with record and runtime secret together", async () => {
    m.credentialFindUnique.mockResolvedValue({ status: "CONNECTED", deletedAt: null });
    process.env.HV_PROVIDER_BOSTA_API_KEY = "bq_live_x";
    expect(await resolveProviderConnection("tenant-1", "bosta")).toBe("CONNECTED");
    m.credentialFindUnique.mockResolvedValue({ status: "PENDING", deletedAt: null });
    expect(await resolveProviderConnection("tenant-1", "bosta")).toBe("PENDING_CONFIG");
  });

  it("refuses booking through an unconnected provider — before any network call", async () => {
    m.credentialFindUnique.mockResolvedValue(null);
    await expect(requireConnectedAdapter("tenant-1", "bosta")).rejects.toBeInstanceOf(ProviderNotConnectedError);
    await expect(requireConnectedAdapter("tenant-1", "mylerz" as ProviderId)).rejects.toBeInstanceOf(ProviderNotConnectedError);
  });

  it("names the environment secret per provider, never a raw key from a client", () => {
    expect(apiKeyEnvName("onetrolley" as ProviderId)).toBe("HV_PROVIDER_ONETROLLEY_API_KEY");
  });
});
