import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(), requirePermission: vi.fn(), hotelFind: vi.fn(), hotelFindMany: vi.fn(), propertyFindFirst: vi.fn(),
  propertyCreate: vi.fn(), propertyUpdate: vi.fn(), propertyFindMany: vi.fn(), transaction: vi.fn(), audit: vi.fn(), managed: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: mocks.actor }));
vi.mock("@/lib/auth/rbac", () => ({
  PermissionDeniedError: class PermissionDeniedError extends Error {},
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: mocks.audit }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    hotel: { findFirst: mocks.hotelFind, findMany: mocks.hotelFindMany },
    property: { findFirst: mocks.propertyFindFirst, findMany: mocks.propertyFindMany },
    $transaction: mocks.transaction,
  },
}));

import { PermissionDeniedError } from "@/lib/auth/rbac";
import { GET, POST } from "@/app/api/v2/properties/route";
import { PATCH } from "@/app/api/v2/properties/[propertyId]/route";

const actor = { id: "owner-1", tenantId: "tenant-1", platformRole: "HOTEL", hotelId: "hotel-1" };
const jsonRequest = (method: string, body: unknown) => new Request("https://example.test/api/v2/properties?tenantId=foreign", {
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const ctx = (propertyId = "prop-1") => ({ params: Promise.resolve({ propertyId }) });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requirePermission.mockResolvedValue(undefined);
  mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<unknown>) => run({ property: { create: mocks.propertyCreate, update: mocks.propertyUpdate } }));
  mocks.propertyCreate.mockResolvedValue({ id: "prop-new", name: "Hurghada Resort", city: "Hurghada", roomCount: 420 });
  mocks.propertyUpdate.mockResolvedValue({ id: "prop-1", name: "North Wing", city: "Hurghada", roomCount: 200 });
  mocks.hotelFind.mockResolvedValue({ id: "hotel-1" });
  mocks.hotelFindMany.mockResolvedValue([{ id: "hotel-1" }]);
  mocks.propertyFindFirst.mockResolvedValue({ id: "prop-1", name: "North Wing", hotelId: "hotel-1", tenantId: "tenant-1", roomCount: null, city: "Hurghada", revenueCurrency: null });
});

describe("POST /api/v2/properties", () => {
  const body = { name: "Hurghada Resort", city: "Hurghada", governorate: "Red Sea", address: "Corniche", roomCount: 420 };

  it("rejects an unauthenticated caller, a non-hotel role and a role without order:create", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await POST(jsonRequest("POST", body))).status).toBe(401);

    mocks.actor.mockResolvedValue({ ...actor, platformRole: "SUPPLIER" });
    expect((await POST(jsonRequest("POST", body))).status).toBe(403);
    expect(mocks.requirePermission).not.toHaveBeenCalled();

    mocks.actor.mockResolvedValue(actor);
    mocks.requirePermission.mockRejectedValue(new PermissionDeniedError("missing"));
    const denied = await POST(jsonRequest("POST", body));
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: "ORDER_CREATE_PERMISSION_REQUIRED" });
  });

  it("rejects an invalid property and a hotel without an organisation profile", async () => {
    mocks.actor.mockResolvedValue(actor);
    const invalid = await POST(jsonRequest("POST", { name: "A" }));
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error).toBe("INVALID_PROPERTY_INPUT");

    mocks.hotelFind.mockResolvedValue(null);
    const noHotel = await POST(jsonRequest("POST", body));
    expect(noHotel.status).toBe(409);
    expect(await noHotel.json()).toMatchObject({ error: "HOTEL_PROFILE_REQUIRED", detail: expect.stringMatching(/bound to this account is unavailable/i) });
    expect(mocks.hotelFindMany).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses an unbound non-group hotel actor before permission, hotel lookup or write", async () => {
    for (const unbound of [
      { ...actor, hotelId: null, role: "CLERK" },
      { ...actor, hotelId: null, role: "GM" },
      { ...actor, hotelId: null, role: undefined },
    ]) {
      mocks.actor.mockResolvedValue(unbound);
      const response = await POST(jsonRequest("POST", body));
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({ error: "PROPERTY_SCOPE_REQUIRED" });
      expect(mocks.requirePermission).not.toHaveBeenCalled();
      expect(mocks.hotelFind).not.toHaveBeenCalled();
      expect(mocks.hotelFindMany).not.toHaveBeenCalled();
      expect(mocks.propertyCreate).not.toHaveBeenCalled();
    }
  });

  it("creates under the only ACTIVE tenant hotel for an authorised unbound portfolio role", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: null, role: "OWNER" });
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(201);
    expect(mocks.hotelFind).not.toHaveBeenCalled();
    expect(mocks.hotelFindMany.mock.calls[0][0]).toMatchObject({
      where: { tenantId: "tenant-1", status: "ACTIVE", deletedAt: null },
      select: { id: true }, orderBy: { id: "asc" }, take: 2,
    });
    expect(mocks.propertyCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-1", hotelId: "hotel-1" });
  });

  it("returns an actionable conflict when an unbound portfolio actor has zero active tenant hotels", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: null, role: "OWNER" });
    mocks.hotelFindMany.mockResolvedValue([]);
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: "HOTEL_PROFILE_REQUIRED",
      detail: expect.stringMatching(/No active hotel profile is linked to this organisation/i),
    });
    expect(mocks.hotelFind).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.propertyCreate).not.toHaveBeenCalled();
  });

  it("fails closed with an actionable conflict when multiple active tenant hotels exist", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: null, role: "REGIONAL_GM" });
    mocks.hotelFindMany.mockResolvedValue([{ id: "hotel-1" }, { id: "hotel-2" }]);
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: "HOTEL_PROFILE_AMBIGUOUS",
      detail: expect.stringMatching(/Multiple active hotel profiles exist/i),
    });
    expect(mocks.hotelFind).not.toHaveBeenCalled();
    expect(mocks.hotelFindMany.mock.calls[0][0]).toMatchObject({
      where: { tenantId: "tenant-1", status: "ACTIVE", deletedAt: null }, take: 2,
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.propertyCreate).not.toHaveBeenCalled();
  });

  it("keeps a bound actor on its bound tenant-scoped hotel even when other hotels exist", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: "hotel-1" });
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(201);
    expect(mocks.hotelFind.mock.calls[0][0]).toMatchObject({
      where: { tenantId: "tenant-1", id: "hotel-1", deletedAt: null },
      select: { id: true },
    });
    expect(mocks.hotelFindMany).not.toHaveBeenCalled();
    expect(mocks.propertyCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-1", hotelId: "hotel-1" });
  });

  it("keeps cross-tenant protection for a bound actor: a foreign hotel id is queried only inside its own tenant", async () => {
    mocks.actor.mockResolvedValue({ ...actor, tenantId: "tenant-1", hotelId: "foreign-hotel" });
    mocks.hotelFind.mockResolvedValue(null);
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: "HOTEL_PROFILE_REQUIRED" });
    expect(mocks.hotelFind.mock.calls[0][0].where).toMatchObject({
      tenantId: "tenant-1", id: "foreign-hotel", deletedAt: null,
    });
    expect(mocks.hotelFindMany).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("creates the property inside the actor's tenant and hotel and records the audit entry", async () => {
    mocks.actor.mockResolvedValue(actor);
    const response = await POST(jsonRequest("POST", body));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ property: { id: "prop-new", name: "Hurghada Resort", roomCount: 420 } });
    expect(mocks.hotelFind.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", id: "hotel-1", deletedAt: null });
    expect(mocks.propertyCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-1", hotelId: "hotel-1", name: "Hurghada Resort", address: "Corniche", city: "Hurghada", governorate: "Red Sea", roomCount: 420 });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "HOTEL", actionType: "UPDATED", tenantId: "tenant-1", actorId: "owner-1",
      changes: expect.objectContaining({ kind: "PROPERTY_CREATED", propertyId: "prop-new" }),
    }), expect.anything());
  });
});

describe("PATCH /api/v2/properties/[propertyId]", () => {
  it("refuses a foreign property and validates the room count", async () => {
    mocks.actor.mockResolvedValue(actor);
    mocks.propertyFindFirst.mockResolvedValue(null);
    const foreign = await PATCH(jsonRequest("PATCH", { roomCount: 200 }), ctx("foreign"));
    expect(foreign.status).toBe(404);
    expect(mocks.propertyFindFirst.mock.calls[0][0].where).toMatchObject({ id: "foreign", tenantId: "tenant-1", deletedAt: null });
    expect(mocks.transaction).not.toHaveBeenCalled();

    mocks.propertyFindFirst.mockResolvedValue({ id: "prop-1", name: "North Wing", hotelId: "hotel-1", tenantId: "tenant-1", roomCount: null, city: "Hurghada", revenueCurrency: null });
    const invalid = await PATCH(jsonRequest("PATCH", { roomCount: 0 }), ctx());
    expect(invalid.status).toBe(400);
    const empty = await PATCH(jsonRequest("PATCH", {}), ctx());
    expect(empty.status).toBe(400);
  });

  it("refuses an unbound non-group hotel actor before reading or updating the property", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: null, role: "CLERK" });
    const response = await PATCH(jsonRequest("PATCH", { roomCount: 200 }), ctx());
    expect(response.status).toBe(404);
    expect(mocks.propertyFindFirst).not.toHaveBeenCalled();
    expect(mocks.propertyUpdate).not.toHaveBeenCalled();
  });

  it("sets the room count of a reachable property and audits the change", async () => {
    mocks.actor.mockResolvedValue(actor);
    const response = await PATCH(jsonRequest("PATCH", { roomCount: 200 }), ctx());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ property: { id: "prop-1", roomCount: 200 } });
    expect(mocks.propertyUpdate.mock.calls[0][0]).toMatchObject({ where: { id: "prop-1" }, data: { roomCount: 200 } });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "HOTEL", actionType: "UPDATED", tenantId: "tenant-1",
      changes: expect.objectContaining({ kind: "PROPERTY_UPDATED", propertyId: "prop-1", roomCount: 200 }),
    }), expect.anything());
  });
});

describe("GET /api/v2/properties", () => {
  it("returns the canonical Property rows scoped to the caller's tenant, never hotels", async () => {
    mocks.actor.mockResolvedValue(actor);
    mocks.propertyFindMany.mockResolvedValue([{ id: "prop-1", name: "North Wing", city: "Hurghada", roomCount: 200, tenantId: "tenant-1" }]);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ properties: [{ id: "prop-1", name: "North Wing", city: "Hurghada", roomCount: 200 }] });
    expect(mocks.propertyFindMany.mock.calls[0][0].where).toMatchObject({ deletedAt: null, tenantId: "tenant-1", hotelId: "hotel-1" });
  });

  it("returns no properties for an unbound non-group hotel actor", async () => {
    mocks.actor.mockResolvedValue({ ...actor, hotelId: null, role: "CLERK" });
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ properties: [] });
    expect(mocks.propertyFindMany).not.toHaveBeenCalled();
  });

  it("returns no properties for a supplier and requires authentication", async () => {
    mocks.actor.mockResolvedValue({ ...actor, platformRole: "SUPPLIER" });
    const supplier = await GET();
    expect(supplier.status).toBe(200);
    expect(await supplier.json()).toEqual({ properties: [] });
    expect(mocks.propertyFindMany).not.toHaveBeenCalled();

    mocks.actor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });
});
