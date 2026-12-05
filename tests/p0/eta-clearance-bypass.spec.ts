import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ audit: vi.fn() }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));

import {
  ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
  ETA_CLEARANCE_BYPASS_LABEL,
  EtaClearanceBypassInProductionError,
  etaClearanceBypassActive,
  etaClearanceBypassRequested,
  isProductionDeployment,
} from "@/lib/eta/clearance";
import { ordersMovedWithoutClearance, stampEtaClearanceBypass } from "@/lib/eta/clearance-stamp";

const staging = { HV_ENVIRONMENT: "staging" };
const production = { HV_ENVIRONMENT: "production" };

describe("deployment environment", () => {
  it("treats an unset environment as production", () => {
    expect(isProductionDeployment({})).toBe(true);
    expect(isProductionDeployment({ NODE_ENV: "production" })).toBe(true);
  });

  it("treats production and unknown labels as production", () => {
    expect(isProductionDeployment(production)).toBe(true);
    expect(isProductionDeployment({ HV_ENVIRONMENT: "prod-eu" })).toBe(true);
  });

  it("treats declared staging, development and test as non-production", () => {
    expect(isProductionDeployment(staging)).toBe(false);
    expect(isProductionDeployment({ HV_ENVIRONMENT: "development" })).toBe(false);
    expect(isProductionDeployment({ HV_ENVIRONMENT: " Test " })).toBe(false);
  });
});

describe("the clearance switch", () => {
  it("is off when the flag is unset, in any environment", () => {
    expect(etaClearanceBypassRequested(staging)).toBe(false);
    expect(etaClearanceBypassActive(staging)).toBe(false);
    expect(etaClearanceBypassActive(production)).toBe(false);
    expect(etaClearanceBypassActive({})).toBe(false);
  });

  it("is on in a declared non-production deployment", () => {
    expect(etaClearanceBypassActive({ ...staging, HV_ETA_CLEARANCE_BYPASS: "1" })).toBe(true);
  });

  it("refuses to work on production", () => {
    expect(() => etaClearanceBypassActive({ ...production, HV_ETA_CLEARANCE_BYPASS: "1" })).toThrow(
      EtaClearanceBypassInProductionError,
    );
    expect(() => etaClearanceBypassActive({ HV_ETA_CLEARANCE_BYPASS: "1" })).toThrow(
      EtaClearanceBypassInProductionError,
    );
  });

  it("only accepts the literal value 1", () => {
    expect(etaClearanceBypassRequested({ ...staging, HV_ETA_CLEARANCE_BYPASS: "true" })).toBe(false);
    expect(etaClearanceBypassActive({ ...staging, HV_ETA_CLEARANCE_BYPASS: "true" })).toBe(false);
  });
});

describe("stamping an order that moved without clearance", () => {
  beforeEach(() => vi.clearAllMocks());

  const stamp = { orderId: "order-1", tenantId: "tenant-1", actorId: "user-1", actorRole: "SUPPLIER", from: "CONFIRMED", to: "IN_TRANSIT" };

  it("writes one audit entry with the bypass label", async () => {
    const tx = { auditLog: { findFirst: vi.fn().mockResolvedValue(null) } };
    m.audit.mockResolvedValue("audit-1");
    await expect(stampEtaClearanceBypass(tx as never, stamp)).resolves.toBe("audit-1");
    expect(m.audit).toHaveBeenCalledTimes(1);
    expect(m.audit).toHaveBeenCalledWith(
      expect.objectContaining({
        entityName: "ORDER",
        entityId: "order-1",
        actionType: ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
        tenantId: "tenant-1",
        changes: expect.objectContaining({ label: ETA_CLEARANCE_BYPASS_LABEL, from: "CONFIRMED", to: "IN_TRANSIT" }),
      }),
      tx,
    );
  });

  it("keeps the first stamp and does not append again", async () => {
    const tx = { auditLog: { findFirst: vi.fn().mockResolvedValue({ id: "audit-0" }) } };
    await expect(stampEtaClearanceBypass(tx as never, stamp)).resolves.toBe("audit-0");
    expect(m.audit).not.toHaveBeenCalled();
  });
});

describe("reading the stamp back", () => {
  it("returns the stamped order ids and nothing else", async () => {
    const client = { auditLog: { findMany: vi.fn().mockResolvedValue([{ entityId: "order-2" }]) } };
    const found = await ordersMovedWithoutClearance(client as never, ["order-1", "order-2"]);
    expect([...found]).toEqual(["order-2"]);
  });

  it("does not query when there is nothing to check", async () => {
    const client = { auditLog: { findMany: vi.fn() } };
    await expect(ordersMovedWithoutClearance(client as never, [])).resolves.toEqual(new Set());
    expect(client.auditLog.findMany).not.toHaveBeenCalled();
  });
});
