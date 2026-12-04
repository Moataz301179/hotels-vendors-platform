import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ actor: vi.fn(), find: vi.fn(), update: vi.fn(), audit: vi.fn(), tx: vi.fn() }));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({ prisma: { supplier: { findFirst: m.find, update: m.update }, $transaction: m.tx } }));

import { PATCH } from "@/app/api/v2/suppliers/verification/route";

const patch = (body: unknown) => PATCH(new Request("https://x.test/api/v2/suppliers/verification", { method: "PATCH", body: JSON.stringify(body) }));
const ok = { id: "s1", verified: true, reviewNote: "Tax card and registry checked" };

describe("supplier verification PATCH tax ID guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.actor.mockResolvedValue({ id: "a1", platformRole: "ADMIN" });
    m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: false, taxId: "123-456" });
    m.tx.mockImplementation(async (fn: (tx: unknown) => unknown) => fn({ supplier: { update: m.update } }));
  });

  it("verifies a supplier that has a tax ID and writes the audit entry", async () => {
    const res = await patch(ok);
    expect(res.status).toBe(200);
    expect(m.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { isVerified: true } });
    expect(m.audit).toHaveBeenCalledTimes(1);
  });

  it("refuses to verify a supplier with a blank or whitespace tax ID and writes nothing", async () => {
    for (const taxId of ["", "   "]) {
      m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: false, taxId });
      const res = await patch(ok);
      expect(res.status).toBe(409);
    }
    expect(m.update).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("still lets an admin revoke verification when the tax ID is blank", async () => {
    m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: true, taxId: "" });
    const res = await patch({ ...ok, verified: false });
    expect(res.status).toBe(200);
    expect(m.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { isVerified: false } });
  });

  it("rejects non-admins and a short review note before reading the supplier", async () => {
    m.actor.mockResolvedValue({ id: "u1", platformRole: "SUPPLIER" });
    expect((await patch(ok)).status).toBe(403);
    m.actor.mockResolvedValue({ id: "a1", platformRole: "ADMIN" });
    expect((await patch({ ...ok, reviewNote: "short" })).status).toBe(400);
    expect(m.find).not.toHaveBeenCalled();
  });

  it("refuses system-generated placeholder tax IDs (HV-PENDING-, FC-) on verify and writes nothing", async () => {
    for (const taxId of ["HV-PENDING-abc123def456", "hv-pending-1", "FC-12345678", "fc-x"]) {
      m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: false, taxId });
      expect((await patch(ok)).status).toBe(409);
    }
    expect(m.update).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("accepts a real-looking tax ID in either dashed or plain form and does not block revoking a placeholder supplier", async () => {
    m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: false, taxId: "252-531-892" });
    expect((await patch(ok)).status).toBe(200);
    m.find.mockResolvedValue({ id: "s1", tenantId: "t1", isVerified: true, taxId: "FC-12345678" });
    expect((await patch({ ...ok, verified: false })).status).toBe(200);
  });
});
