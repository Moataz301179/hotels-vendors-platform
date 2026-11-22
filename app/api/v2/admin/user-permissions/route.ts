import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { managedHotelTenant, managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { ensureRoleIdForUserRole } from "@/lib/auth/role-mapping";

const roleInput = z.object({ tenantId: z.string().min(1), userId: z.string().min(1), role: z.enum(["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "DEPARTMENT_HEAD", "CLERK", "RECEIVING_CLERK", "LOGISTICS_COORDINATOR"]) });

async function requireAdmin() {
  const actor = await getActor();
  if (!actor) return { error: NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 }) } as const;
  if (actor.platformRole !== "ADMIN") return { error: NextResponse.json({ error: "ADMIN_ROLE_REQUIRED" }, { status: 403 }) } as const;
  return { actor } as const;
}

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const tenants = await managedHotelTenants({ userId: auth.actor.id, tenantId: auth.actor.tenantId, platformRole: auth.actor.platformRole });
  if (!tenants) return NextResponse.json({ error: "PLATFORM_TENANT_REQUIRED" }, { status: 403 });
  const tenantId = new URL(request.url).searchParams.get("tenantId");
  if (!tenantId) return NextResponse.json({ grants: [], users: [], tenants });
  if (!tenants.some((tenant) => tenant.id === tenantId)) return NextResponse.json({ error: "HOTEL_TENANT_NOT_FOUND" }, { status: 404 });
  // G2: individual permission grants were retired. Return an empty list so
  // older admin clients keep working; permissions now flow from roles only.
  const users = await prisma.user.findMany({
    where: { tenantId, status: "ACTIVE", deletedAt: null },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ grants: [], users, tenants });
}

/**
 * G2: individual permission grants are retired. Permissions are assigned to
 * roles only (PATCH below updates the member's organization role). This stub
 * keeps the old contract from breaking callers while refusing every write.
 */
export async function POST() {
  return NextResponse.json(
    { error: "INDIVIDUAL_GRANTS_RETIRED", detail: "Permissions are assigned to roles, not individuals. Use PATCH with an organization role." },
    { status: 410 },
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const parsed = roleInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "TENANT_USER_AND_ROLE_REQUIRED" }, { status: 400 });
  const targetTenant = await managedHotelTenant({ userId: auth.actor.id, tenantId: auth.actor.tenantId, platformRole: auth.actor.platformRole }, parsed.data.tenantId);
  if (!targetTenant) return NextResponse.json({ error: "HOTEL_TENANT_NOT_FOUND" }, { status: 404 });
  const user = await prisma.user.findFirst({ where: { id: parsed.data.userId, tenantId: targetTenant.id, status: "ACTIVE", deletedAt: null }, select: { id: true, role: true, roleId: true } });
  if (!user) return NextResponse.json({ error: "HOTEL_MEMBER_NOT_FOUND" }, { status: 404 });
  const updated = await prisma.$transaction(async (tx) => {
    // G2: the enum alone drives the Authority Matrix, but RBAC reads roleId.
    // Resolve the permission-bearing Role for this tenant and write both so a
    // demotion actually removes access and a promotion actually grants it.
    const roleId = await ensureRoleIdForUserRole(tx, targetTenant.id, parsed.data.role);
    const member = await tx.user.update({ where: { id: user.id }, data: { role: parsed.data.role, roleId } });
    await appendAuditEntry({ entityName: "USER", entityId: member.id, actionType: "UPDATED", tenantId: targetTenant.id, actorId: auth.actor.id, actorRole: auth.actor.platformRole, changes: { organizationRole: { from: user.role, to: member.role }, roleId: { from: user.roleId, to: roleId } } }, tx);
    return member;
  });
  return NextResponse.json({ user: updated });
}

/** G2: individual permission grants are retired; there is nothing to revoke. */
export async function DELETE() {
  return NextResponse.json(
    { error: "INDIVIDUAL_GRANTS_RETIRED", detail: "Permissions are assigned to roles, not individuals." },
    { status: 410 },
  );
}
