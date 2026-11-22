import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth/rbac";
import type { TenantContext } from "@/lib/tenant/scope";

/**
 * Cross-tenant administration is the one deliberate exception to tenant
 * isolation (G1). It is only reachable by a platform administrator that holds
 * the explicit `admin:manage_tenants` permission, checked here server-side on
 * every call so no route can accidentally skip it.
 */
async function assertCrossTenantAuthority(ctx: TenantContext) {
  await requirePermission(ctx, "admin:manage_tenants");
}

export async function managedHotelTenants(ctx: TenantContext) {
  await assertCrossTenantAuthority(ctx);
  const platformTenant = await prisma.tenant.findFirst({
    where: { id: ctx.tenantId, type: "PLATFORM", status: "ACTIVE", deletedAt: null },
    select: { id: true },
  });
  if (!platformTenant) return null;
  return prisma.tenant.findMany({
    where: { type: "HOTEL_GROUP", status: "ACTIVE", deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function managedHotelTenant(ctx: TenantContext, tenantId: string) {
  await assertCrossTenantAuthority(ctx);
  const tenants = await managedHotelTenants(ctx);
  return tenants?.find((tenant) => tenant.id === tenantId) ?? null;
}
