import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ actor: vi.fn(), users: vi.fn(), user: vi.fn(), tenantUpdate: vi.fn(), audit: vi.fn(), transaction: vi.fn() }));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findMany: m.users, findFirst: m.user }, $transaction: m.transaction } }));

import { GET, PATCH } from "@/app/api/v2/admin/tax-verification/route";

const admin = { id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN" };
const hotelActor = { id: "hotel-owner", tenantId: "hotel-tenant", platformRole: "HOTEL" };
const request = (body: unknown) => new Request("https://hotelsvendors.com/api/v2/admin/tax-verification", {
  method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const target = { id: "hotel-user", tenantId: "hotel-tenant", platformRole: "HOTEL", tenant: { id: "hotel-tenant", taxId: "EG-123", verificationStatus: "PENDING" } };

describe("admin tax verification queue (separate from account approval)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(admin);
    m.users.mockResolvedValue([{ id: "hotel-user", email: "owner@example.test", name: "Owner", platformRole: "HOTEL", role: "OWNER", tenant: { id: "hotel-tenant", name: "Hotel", taxId: "EG-123", verificationStatus: "PENDING" }, hotel: { name: "Hotel", commercialReg: "CR-1" }, supplier: null }]);
    m.user.mockResolvedValue(target);
    m.audit.mockResolvedValue(undefined);
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({ tenant: { update: m.tenantUpdate } }));
  });

  it("refuses a non-admin role", async () => {
    m.actor.mockResolvedValue(hotelActor);
    expect((await GET()).status).toBe(403);
    expect((await PATCH(request({ userId: "hotel-user", taxVerification: "VERIFY", reviewNote: "Tax identity checked against documents." }))).status).toBe(403);
  });

  it("lists only unverified hotel and supplier organisations", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(m.users.mock.calls[0][0].where).toMatchObject({ platformRole: { in: ["HOTEL", "SUPPLIER"] }, tenant: { deletedAt: null, verificationStatus: { not: "VERIFIED" } } });
    expect(await response.json()).toMatchObject({ users: [{ id: "hotel-user", commercialReg: "CR-1", verificationStatus: "PENDING" }] });
  });

  it("requires an explicit selection and a review note", async () => {
    expect((await PATCH(request({ userId: "hotel-user", reviewNote: "Tax identity checked against documents." }))).status).toBe(400);
    expect((await PATCH(request({ userId: "hotel-user", taxVerification: "VERIFY", reviewNote: "short" }))).status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("verifies the tenant tax state without changing the user's account status", async () => {
    const response = await PATCH(request({ userId: "hotel-user", taxVerification: "VERIFY", reviewNote: "Tax identity checked against documents." }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ updated: true, taxVerification: "VERIFIED" });
    expect(m.transaction.mock.calls[0][0]).toBeTypeOf("function");
    expect(m.tenantUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "hotel-tenant" }, data: expect.objectContaining({ verificationStatus: "VERIFIED", verifiedBy: "platform-admin" }) }));
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "TENANT", actionType: "STATUS_CHANGED", tenantId: "hotel-tenant",
      changes: expect.objectContaining({ kind: "TAX_VERIFICATION_DECISION", from: "PENDING", to: "VERIFIED" }),
    }), expect.anything());
  });

  it("refuses VERIFY when the tenant has no tax ID and records explicit PENDING/REJECT decisions", async () => {
    m.user.mockResolvedValue({ ...target, tenant: { ...target.tenant, taxId: null } });
    const missing = await PATCH(request({ userId: "hotel-user", taxVerification: "VERIFY", reviewNote: "Tax identity checked against documents." }));
    expect(missing.status).toBe(409);
    expect(await missing.json()).toEqual({ error: "TAX_ID_REQUIRED" });
    expect(m.tenantUpdate).not.toHaveBeenCalled();

    m.user.mockResolvedValue(target);
    const rejected = await PATCH(request({ userId: "hotel-user", taxVerification: "REJECT", reviewNote: "Tax identity documents did not match." }));
    expect(rejected.status).toBe(200);
    expect(await rejected.json()).toEqual({ updated: true, taxVerification: "REJECTED" });
    expect(m.tenantUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ verificationStatus: "REJECTED" }) }));
  });
});
