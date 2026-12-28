import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  tenantUpdate: vi.fn(),
  hotelFind: vi.fn(),
  hotelCreate: vi.fn(),
  factoringCreate: vi.fn(),
  userUpdate: vi.fn(),
  progressUpsert: vi.fn(),
  audit: vi.fn(),
  transaction: vi.fn(),
  role: vi.fn(), permission: vi.fn(), rolePermission: vi.fn(), policy: vi.fn(), authority: vi.fn(), lock:vi.fn(), propertyCreate: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getOnboardingActor: m.actor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  tenant: { update: m.tenantUpdate },
  hotel: { findFirst: m.hotelFind, create: m.hotelCreate },
  user: { update: m.userUpdate },
  onboardingProgress: { upsert: m.progressUpsert },
  $transaction: m.transaction,
} }));

import { POST } from "@/app/api/v2/onboarding/route";

describe("hotel onboarding", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "hotel-user", tenantId: "hotel-tenant", platformRole: "HOTEL", email: "buyer@example.test", status: "PENDING_VERIFICATION" });
    m.hotelFind.mockResolvedValue(null);
    m.hotelCreate.mockResolvedValue({ id: "hotel-record" });
    m.propertyCreate.mockResolvedValue({ id: "property-record" });
    m.progressUpsert.mockResolvedValue({ id: "progress-record" });
    m.role.mockResolvedValue({id:'owner-role'});m.permission.mockResolvedValue({id:'permission'});
    m.policy.mockResolvedValue({id:'policy'});m.authority.mockResolvedValue({id:'authority'});
    m.transaction.mockImplementation((callback) => callback({
      $executeRaw:m.lock,role:{upsert:m.role},permission:{upsert:m.permission},rolePermission:{upsert:m.rolePermission},procurementApprovalPolicy:{create:m.policy},authorityRule:{create:m.authority},
      tenant: { update: m.tenantUpdate },
      hotel: { create: m.hotelCreate, findFirst:m.hotelFind },
      property: { create: m.propertyCreate },
      factoringCompany: { create: m.factoringCreate },
      user: { update: m.userUpdate, findFirst: async ({ where }: { where: Record<string, any> }) => (where.OR ? null : { id: "hotel-user", role: null, roleId: null }) },
      $executeRaw: async () => 0,
      onboardingProgress: { upsert: m.progressUpsert },
    }));
  });

  it("links the onboarding member to the hotel record it creates", async () => {
    const response = await POST(new Request("https://hotelsvendors.test/api/v2/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Example Hotel", taxId: "EG-123", city: "Cairo", governorate: "Cairo" }),
    }));

    expect(response.status).toBe(201);
    expect(m.hotelCreate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ tenantId: "hotel-tenant", taxId: "EG-123" }) }));
    expect(m.propertyCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ tenantId: "hotel-tenant", hotelId: "hotel-record", name: "Example Hotel", city: "Cairo", governorate: "Cairo", address: "Cairo", roomCount: null }) });
    expect(m.userUpdate).toHaveBeenCalledWith({ where: { id: "hotel-user" }, data: { hotelId: "hotel-record",role:'OWNER',roleId:'owner-role', status: "ACTIVE" } });
    expect(m.policy).toHaveBeenCalledWith({data:{tenantId:'hotel-tenant',primaryApproverId:'hotel-user',createdById:'hotel-user'}});
    expect(m.authority).toHaveBeenCalledWith({data:expect.objectContaining({tenantId:'hotel-tenant',hotelId:'hotel-record',role:'OWNER',action:'APPROVE'})});
    expect(m.permission).toHaveBeenCalledWith(expect.objectContaining({where:{code:'order:approve'}}));
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({ entityName: "ONBOARDING", entityId: "hotel-record", tenantId: "hotel-tenant" }), expect.anything());
  });

  it("records the first property with the hotel owner's chosen name, address and room count", async () => {
    const response = await POST(new Request("https://hotelsvendors.test/api/v2/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Red Sea Group", taxId: "EG-456", city: "Hurghada", governorate: "Red Sea", address: "Corniche Road", propertyName: "Hurghada Resort", roomCount: 420 }),
    }));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ property: { id: "property-record" } });
    expect(m.propertyCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ name: "Hurghada Resort", address: "Corniche Road", city: "Hurghada", governorate: "Red Sea", roomCount: 420 }) });
  });

  it("returns a controlled conflict when the tax ID or contact identity is already registered", async () => {
    m.transaction.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "test" }));
    const response = await POST(new Request("https://hotelsvendors.test/api/v2/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Example Hotel", taxId: "EG-123", city: "Cairo", governorate: "Cairo" }),
    }));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "An organization with this tax ID or contact identity already exists." });
  });

  it("binds a factoring onboarding record back to its user", async () => {
    m.actor.mockResolvedValue({ id: "funder-user", tenantId: "funder-tenant", platformRole: "FACTORING", email: "funder@example.test", status: "PENDING_VERIFICATION" });
    m.factoringCreate.mockResolvedValue({ id: "funder-record" });
    m.transaction.mockImplementation((callback) => callback({
      tenant: { update: m.tenantUpdate },
      factoringCompany: { create: m.factoringCreate },
      user: { update: m.userUpdate, findFirst: async () => null },
      $executeRaw: async () => 0,
      onboardingProgress: { upsert: m.progressUpsert },
    }));

    const response = await POST(new Request("https://hotelsvendors.test/api/v2/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Example Funder", taxId: "EG-FUNDER-123", city: "Cairo", governorate: "Cairo" }),
    }));

    expect(response.status).toBe(201);
    expect(m.userUpdate).toHaveBeenCalledWith({ where: { id: "funder-user" }, data: { factoringCompanyId: "funder-record" } });
  });
});
