import type { Prisma } from '@prisma/client';

/**
 * The first user of a hotel tenant is its owner.
 *
 * The role, its permissions and the assignment are created inside the caller's
 * transaction so a tenant never exists without an owner, and the call is safe to
 * repeat: a second call finds the owner already in place and changes nothing.
 * Only the tenant's first user can become owner; a later user is never promoted
 * over an existing owner.
 */
export const HOTEL_OWNER_PERMISSIONS = ['order:read', 'order:create', 'order:approve', 'order:reject', 'order:update', 'planning:supervise', 'planning:approve_directive', 'planning:approve_schedule'] as const;

type HotelOwnerTx = Pick<Prisma.TransactionClient, 'role' | 'permission' | 'rolePermission' | 'user'>;

export async function ensureHotelOwnerRole(
  tx: HotelOwnerTx,
  { tenantId, userId }: { tenantId: string; userId: string },
): Promise<{ roleId: string; assigned: boolean }> {
  const ownerRole = await tx.role.upsert({
    where: { tenantId_name: { tenantId, name: 'HOTEL_OWNER' } },
    update: {},
    create: { tenantId, name: 'HOTEL_OWNER', isGlobal: false },
    select: { id: true },
  });

  for (const code of HOTEL_OWNER_PERMISSIONS) {
    const permission = await tx.permission.upsert({ where: { code }, update: {}, create: { code, name: code }, select: { id: true } });
    await tx.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: ownerRole.id, permissionId: permission.id } },
      update: {},
      create: { roleId: ownerRole.id, permissionId: permission.id },
    });
  }

  const current = await tx.user.findFirst({ where: { id: userId, tenantId, deletedAt: null }, select: { id: true, role: true, roleId: true } });
  if (!current) return { roleId: ownerRole.id, assigned: false };
  // An owner is recognised by the role string as well as the roleId: a user whose role says OWNER
  // but whose roleId points somewhere else is still the tenant's owner, and a second owner must
  // not be created beside them.
  const existingOwner = await tx.user.findFirst({
    where: { tenantId, deletedAt: null, id: { not: userId }, OR: [{ roleId: ownerRole.id }, { role: 'OWNER' }] },
    select: { id: true },
  });
  if (existingOwner) return { roleId: ownerRole.id, assigned: current.roleId === ownerRole.id };

  // This user is the tenant's owner, whether or not the roleId already points at the role.
  await tx.user.update({ where: { id: userId }, data: { role: 'OWNER', roleId: ownerRole.id } });
  return { roleId: ownerRole.id, assigned: true };
}
