// Server-only by convention: imported exclusively by admin route handlers.
// No `server-only` import here so P0 Vitest can exercise the role contract.
import type { Prisma, UserRole } from "@prisma/client";

/**
 * Canonical bridge between the two role representations on `User`:
 *
 *  - `User.role`  — the `UserRole` organization enum read by the Authority Matrix
 *                   for approval thresholds (OWNER, GM, CLERK, ...).
 *  - `User.roleId` — the tenant-scoped `Role` record that owns `RolePermission`
 *                   rows, read by G2 RBAC (`lib/auth/rbac.ts`).
 *
 * G2 requires permissions to come only from `roleId -> rolePermission`. If a
 * role change wrote only the enum, demotion/promotion would not change effective
 * access. Every role-assignment path therefore resolves and writes BOTH fields
 * through `ensureRoleIdForUserRole`.
 */
export const USER_ROLE_TO_ROLE_NAME: Record<UserRole, string> = {
  OWNER: "Owner",
  REGIONAL_GM: "Hotel Manager",
  GM: "Hotel Manager",
  FINANCIAL_CONTROLLER: "Hotel Manager",
  DEPARTMENT_HEAD: "Department Head",
  CLERK: "Clerk",
  RECEIVING_CLERK: "Clerk",
  LOGISTICS_COORDINATOR: "Logistics Coordinator",
};

const OWNER_PERMISSIONS = [
  "order:create", "order:read", "order:approve", "order:reject", "order:cancel",
  "order:update", "order:confirm", "product:create", "product:read", "product:update",
  "product:delete", "invoice:create", "invoice:read", "invoice:submit_eta", "invoice:submit",
  "invoice:factor", "user:create", "user:read", "user:update", "user:delete", "report:read",
  "shipping:create_trip", "shipping:read", "factoring:inquire", "factoring:fund",
  "factoring:approve_credit", "fintech:read", "fintech:write", "crm:read", "crm:write",
  "disputes:create", "disputes:read", "disputes:update", "disputes:list", "disputes:resolve",
  "compliance:kyc:read", "compliance:kyc:submit", "audit:read", "integration:manage",
  "planning:supervise", "planning:approve_directive", "planning:approve_schedule",
] as const;

const HOTEL_MANAGER_PERMISSIONS = [
  "order:create", "order:read", "order:approve", "order:reject", "product:read",
  "invoice:read", "invoice:submit_eta", "user:read", "user:update", "report:read",
  "shipping:read", "factoring:inquire", "integration:manage",
  "planning:supervise", "planning:approve_directive", "planning:approve_schedule",
] as const;

const DEPARTMENT_HEAD_PERMISSIONS = [
  "order:create", "order:read", "order:approve", "product:read", "invoice:read", "user:read",
  "planning:supervise",
] as const;

const CLERK_PERMISSIONS = [
  "order:create", "order:read", "product:read", "invoice:read",
] as const;

const LOGISTICS_COORDINATOR_PERMISSIONS = [
  "shipping:create_trip", "shipping:read", "order:read", "report:read",
] as const;

/** Mirrors the seeded role permission sets (see `prisma/seed.ts` roleDefs). */
export const USER_ROLE_PERMISSIONS: Record<UserRole, readonly string[]> = {
  OWNER: OWNER_PERMISSIONS,
  REGIONAL_GM: HOTEL_MANAGER_PERMISSIONS,
  GM: HOTEL_MANAGER_PERMISSIONS,
  FINANCIAL_CONTROLLER: HOTEL_MANAGER_PERMISSIONS,
  DEPARTMENT_HEAD: DEPARTMENT_HEAD_PERMISSIONS,
  CLERK: CLERK_PERMISSIONS,
  RECEIVING_CLERK: CLERK_PERMISSIONS,
  LOGISTICS_COORDINATOR: LOGISTICS_COORDINATOR_PERMISSIONS,
};

/**
 * Resolve (creating if necessary) the permission-bearing, tenant-scoped Role for
 * an organization role and return its id. Idempotent and transaction-safe.
 *
 * The role is scoped to the member's tenant so a hotel group cannot borrow a
 * platform role's permissions. Permission codes are upserted defensively so a
 * tenant created without the full seed still receives a functional role.
 */
export async function ensureRoleIdForUserRole(
  tx: Prisma.TransactionClient,
  tenantId: string,
  userRole: UserRole
): Promise<string> {
  const name = USER_ROLE_TO_ROLE_NAME[userRole];
  if (!name) throw new Error(`UNKNOWN_USER_ROLE: ${userRole}`);

  const role = await tx.role.upsert({
    where: { tenantId_name: { tenantId, name } },
    update: { isGlobal: false, deletedAt: null },
    create: { tenantId, name, isGlobal: false },
  });

  for (const code of USER_ROLE_PERMISSIONS[userRole]) {
    const permission = await tx.permission.upsert({
      where: { code },
      update: {},
      create: { code, name: code },
    });
    await tx.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      update: { deletedAt: null },
      create: { roleId: role.id, permissionId: permission.id },
    });
  }

  return role.id;
}
