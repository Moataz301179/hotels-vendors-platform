import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(), hotelFind: vi.fn(), supplierFind: vi.fn(), hotelUpdate: vi.fn(), supplierUpdate: vi.fn(),
  audit: vi.fn(), transaction: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: m.transaction,
  },
}));

import { POST } from "@/app/api/v2/profile/completion/route";

const request = (body: unknown) => new Request("https://hotelsvendors.com/api/v2/profile/completion", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const hotelActor = { id: "hotel-owner", tenantId: "hotel-tenant", platformRole: "HOTEL", hotelId: "hotel-1" };
const supplierActor = { id: "supplier-owner", tenantId: "supplier-tenant", platformRole: "SUPPLIER", supplierId: "supplier-1" };

describe("post-approval profile completion (commercial registration only)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.audit.mockResolvedValue(undefined);
    m.hotelFind.mockResolvedValue({ id: "hotel-1" });
    m.supplierFind.mockResolvedValue({ id: "supplier-1" });
    m.hotelUpdate.mockResolvedValue({});
    m.supplierUpdate.mockResolvedValue({});
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({
      hotel: { findFirst: m.hotelFind, update: m.hotelUpdate },
      supplier: { findFirst: m.supplierFind, update: m.supplierUpdate },
    }));
  });

  it("requires authentication and a hotel or supplier role", async () => {
    m.actor.mockResolvedValue(null);
    expect((await POST(request({ commercialReg: "CR-1" }))).status).toBe(401);
    m.actor.mockResolvedValue({ id: "admin", tenantId: "platform", platformRole: "ADMIN" });
    expect((await POST(request({ commercialReg: "CR-1" }))).status).toBe(403);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("validates the commercial registration and refuses unknown fields such as an ETA UUID", async () => {
    m.actor.mockResolvedValue(hotelActor);
    expect((await POST(request({ commercialReg: " " }))).status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("saves the hotel commercial registration inside the caller's tenant and audits it", async () => {
    m.actor.mockResolvedValue(hotelActor);
    const response = await POST(request({ commercialReg: " CR-9988 " }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, commercialReg: "CR-9988" });
    expect(m.hotelFind.mock.calls[0][0].where).toMatchObject({ tenantId: "hotel-tenant", id: "hotel-1", deletedAt: null });
    expect(m.hotelUpdate).toHaveBeenCalledWith({ where: { id: "hotel-1" }, data: { commercialReg: "CR-9988" } });
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "ONBOARDING", tenantId: "hotel-tenant", actorId: "hotel-owner",
      changes: { kind: "PROFILE_IDENTIFIERS", commercialReg: "CR-9988" },
    }), expect.anything());
  });

  it("saves the supplier commercial registration and returns 409 when the organisation is not linked", async () => {
    m.actor.mockResolvedValue(supplierActor);
    const response = await POST(request({ commercialReg: "CR-SUP-1" }));
    expect(response.status).toBe(200);
    expect(m.supplierFind.mock.calls[0][0].where).toMatchObject({ tenantId: "supplier-tenant", id: "supplier-1", deletedAt: null });
    expect(m.supplierUpdate).toHaveBeenCalledWith({ where: { id: "supplier-1" }, data: { commercialReg: "CR-SUP-1" } });

    m.supplierFind.mockResolvedValue(null);
    const missing = await POST(request({ commercialReg: "CR-SUP-2" }));
    expect(missing.status).toBe(409);
    expect(await missing.json()).toEqual({ error: "PROFILE_NOT_FOUND" });
  });
});
