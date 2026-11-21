import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  rolePermissionFindFirst: vi.fn(),
  roleFindUnique: vi.fn(),
  grantFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: m.userFindUnique },
    rolePermission: { findFirst: m.rolePermissionFindFirst },
    role: { findUnique: m.roleFindUnique },
    userPermissionGrant: { findFirst: m.grantFindFirst },
  },
}));

import { hasPermission } from "@/lib/auth/rbac";

const ctx = { userId: "user-1", tenantId: "hotel-1", platformRole: "HOTEL" } as never;

describe("G2 RBAC — role-only permission authority", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.userFindUnique.mockResolvedValue({ roleId: "role-1" });
    // A live individual grant exists in every case; it must be inert.
    m.grantFindFirst.mockResolvedValue({ id: "live-grant" });
    m.roleFindUnique.mockResolvedValue({ name: "Clerk" });
    m.rolePermissionFindFirst.mockResolvedValue(null);
  });

  it("ignores a live individual grant when the assigned role does not confer the permission", async () => {
    expect(await hasPermission(ctx, "order:approve")).toBe(false);
    // The authoritative engine must not even consult the retired grant table.
    expect(m.grantFindFirst).not.toHaveBeenCalled();
  });

  it("grants only through roleId -> rolePermission", async () => {
    m.rolePermissionFindFirst.mockImplementation(({ where }: { where: { roleId?: string } }) =>
      where.roleId === "role-1" ? { roleId: "role-1" } : null
    );
    expect(await hasPermission(ctx, "order:approve")).toBe(true);
    expect(m.grantFindFirst).not.toHaveBeenCalled();
  });

  it("allows platform admins without any role lookup", async () => {
    expect(await hasPermission({ ...(ctx as object), platformRole: "ADMIN" } as never, "order:approve")).toBe(true);
    expect(m.userFindUnique).not.toHaveBeenCalled();
  });
});
