import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  permission: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/auth/rbac", () => ({
  requirePermission: m.permission,
  PermissionDeniedError: class PermissionDeniedError extends Error {},
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { tenant: { findFirst: m.findFirst, findMany: m.findMany } },
}));

import { managedHotelTenant, managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";

const adminContext = { userId: "admin-user", tenantId: "platform-tenant", platformRole: "ADMIN" };

describe("cross-tenant administration permission gate", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.permission.mockResolvedValue(undefined);
    m.findFirst.mockResolvedValue({ id: "platform-tenant" });
    m.findMany.mockResolvedValue([{ id: "hotel-tenant", name: "Cairo Hotel Group" }]);
  });

  it("requires admin:manage_tenants before listing manage hotel tenants", async () => {
    await managedHotelTenants(adminContext);
    expect(m.permission).toHaveBeenCalledWith(adminContext, "admin:manage_tenants");
    expect(m.permission.mock.invocationCallOrder[0]).toBeLessThan(m.findFirst.mock.invocationCallOrder[0]!);
  });

  it("requires admin:manage_tenants before resolving a specific target tenant", async () => {
    await managedHotelTenant(adminContext, "hotel-tenant");
    expect(m.permission).toHaveBeenCalledWith(adminContext, "admin:manage_tenants");
  });

  it("denies listing when the permission is refused, without touching the database", async () => {
    m.permission.mockRejectedValue(new Error("Missing permission: admin:manage_tenants"));
    await expect(managedHotelTenants(adminContext)).rejects.toThrow("admin:manage_tenants");
    expect(m.findFirst).not.toHaveBeenCalled();
    expect(m.findMany).not.toHaveBeenCalled();
  });

  it("denies a cross-tenant target when the permission is refused", async () => {
    m.permission.mockRejectedValue(new Error("Missing permission: admin:manage_tenants"));
    await expect(managedHotelTenant(adminContext, "hotel-tenant")).rejects.toThrow("admin:manage_tenants");
    expect(m.findMany).not.toHaveBeenCalled();
  });

  it("keeps the platform-tenant boundary for an authorized caller", async () => {
    m.findFirst.mockResolvedValue(null);
    expect(await managedHotelTenants(adminContext)).toBeNull();
    expect(m.findMany).not.toHaveBeenCalled();
  });

  it("still resolves only hotel groups the platform tenant manages", async () => {
    expect(await managedHotelTenant(adminContext, "hotel-tenant")).toEqual({ id: "hotel-tenant", name: "Cairo Hotel Group" });
    expect(await managedHotelTenant(adminContext, "another-tenant")).toBeNull();
    expect(m.findMany).toHaveBeenCalledWith({
      where: { type: "HOTEL_GROUP", status: "ACTIVE", deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
  });
});
