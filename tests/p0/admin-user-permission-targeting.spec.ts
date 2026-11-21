import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ actor: vi.fn(), tenants: vi.fn(), tenant: vi.fn(), grants: vi.fn(), users: vi.fn(), user: vi.fn(), userUpdate: vi.fn(), permission: vi.fn(), roleUpsert: vi.fn(), permissionUpsert: vi.fn(), rolePermissionUpsert: vi.fn(), upsert: vi.fn(), revoke: vi.fn(), audit: vi.fn(), transaction: vi.fn() }));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: m.tenants, managedHotelTenant: m.tenant }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({ prisma: { userPermissionGrant: { findMany: m.grants, upsert: m.upsert, update: m.revoke }, user: { findMany: m.users, findFirst: m.user, update: m.userUpdate }, permission: { findFirst: m.permission, upsert: m.permissionUpsert }, role: { upsert: m.roleUpsert }, rolePermission: { upsert: m.rolePermissionUpsert }, $transaction: m.transaction } }));

import { DELETE, GET, PATCH, POST } from "@/app/api/v2/admin/user-permissions/route";

const actor = { id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" };
const request = (body: unknown) => new Request("https://hotelsvendors.com/api/v2/admin/user-permissions", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("hotel organization permission authority (G2: role-assigned only)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(actor);
    m.tenants.mockResolvedValue([{ id: "hotel-tenant", name: "Cairo Hotel Group" }]);
    m.tenant.mockResolvedValue({ id: "hotel-tenant", name: "Cairo Hotel Group" });
    m.grants.mockResolvedValue([]);
    m.users.mockResolvedValue([{ id: "hotel-owner", name: "Hotel Owner", email: "owner@example.test", role: "OWNER" }]);
    m.user.mockResolvedValue({ id: "hotel-owner", role: "DEPARTMENT_HEAD", roleId: "old-role-id" });
    m.userUpdate.mockResolvedValue({ id: "hotel-owner", role: "OWNER", roleId: "role-owner" });
    m.permission.mockResolvedValue({ id: "approve-permission", code: "order:approve" });
    m.roleUpsert.mockResolvedValue({ id: "role-owner", name: "Owner", tenantId: "hotel-tenant" });
    m.permissionUpsert.mockImplementation((args: { where: { code: string } }) => Promise.resolve({ id: `perm-${args.where.code}`, code: args.where.code }));
    m.rolePermissionUpsert.mockResolvedValue({ roleId: "role-owner", permissionId: "perm-order:create" });
    m.upsert.mockResolvedValue({ id: "grant-1", tenantId: "hotel-tenant", userId: "hotel-owner" });
    m.revoke.mockResolvedValue({ id: "grant-1" });
    m.audit.mockResolvedValue(undefined);
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({
      userPermissionGrant: { upsert: m.upsert, update: m.revoke },
      user: { update: m.userUpdate },
      role: { upsert: m.roleUpsert },
      permission: { upsert: m.permissionUpsert },
      rolePermission: { upsert: m.rolePermissionUpsert },
    }));
  });

  it("lists only active hotel members, never individual permission grants", async () => {
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/admin/user-permissions?tenantId=hotel-tenant"));

    expect(response.status).toBe(200);
    expect(m.grants).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ grants: [] });
    expect(m.users).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "hotel-tenant", status: "ACTIVE", deletedAt: null } }));
  });

  it("refuses to grant an individual permission", async () => {
    const response = await POST(request({ tenantId: "hotel-tenant", userId: "hotel-owner", permissionCode: "order:approve" }));

    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ error: "INDIVIDUAL_GRANTS_RETIRED" });
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("refuses to revoke an individual permission", async () => {
    const response = await DELETE(request({ tenantId: "hotel-tenant", grantId: "grant-1" }));

    expect(response.status).toBe(410);
    expect(await response.json()).toMatchObject({ error: "INDIVIDUAL_GRANTS_RETIRED" });
    expect(m.revoke).not.toHaveBeenCalled();
  });

  it("assigns both the organization role enum and the permission-bearing roleId, and audits it", async () => {
    const response = await PATCH(request({ tenantId: "hotel-tenant", userId: "hotel-owner", role: "OWNER" }));

    expect(response.status).toBe(200);
    expect(m.user).toHaveBeenCalledWith({ where: { id: "hotel-owner", tenantId: "hotel-tenant", status: "ACTIVE", deletedAt: null }, select: { id: true, role: true, roleId: true } });
    expect(m.roleUpsert).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId_name: { tenantId: "hotel-tenant", name: "Owner" } } }));
    expect(m.userUpdate).toHaveBeenCalledWith({ where: { id: "hotel-owner" }, data: { role: "OWNER", roleId: "role-owner" } });
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "hotel-tenant",
      changes: expect.objectContaining({
        organizationRole: { from: "DEPARTMENT_HEAD", to: "OWNER" },
        roleId: { from: "old-role-id", to: "role-owner" },
      }),
    }), expect.anything());
  });
});
