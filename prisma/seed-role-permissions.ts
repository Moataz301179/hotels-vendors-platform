/**
 * Seed — Least-Privilege Role → Permission Grants
 *
 * Dry run (default, no writes):
 *   npx tsx prisma/seed-role-permissions.ts
 *
 * Apply:
 *   npx tsx prisma/seed-role-permissions.ts --apply
 *
 * Widen scope to roles that already carry grants (NOT the default):
 *   npx tsx prisma/seed-role-permissions.ts --apply --all-roles
 *
 * SCOPE
 *   Fixes the zero-permission-role defect. By default it touches ONLY Role rows
 *   that currently have no RolePermission rows. Role names are not unique —
 *   they are created per tenant — and populated instances range from 2 to 53
 *   grants, so widening by name would overwrite working roles and could break
 *   integration-test expectations.
 *
 * GUARANTEES
 *   - Additive only. Never deletes or revokes an existing grant.
 *   - Never creates Roles, Permissions, Tenants or Users.
 *   - Never writes unless --apply is passed.
 *   - Skips soft-deleted roles.
 *
 * ⚠️  KNOWN LIMITATION — ADMIN BYPASS
 *   lib/auth/rbac.ts short-circuits on platformRole === "ADMIN" before any
 *   Role→Permission lookup. These grants therefore constrain only users whose
 *   platformRole is NOT "ADMIN". Removing that bypass is a separate, sequenced
 *   change: it must be preceded by verifying every ADMIN user's role, or it
 *   will downgrade or lock out an existing administrator.
 */

import { prisma } from "../lib/prisma";

/** Least-privilege baseline. Additive only. Uses existing permission codes. */
const GRANTS: Record<string, readonly string[]> = {
  // Assigned shipments, delivery updates, and the order detail needed to act.
  SHIPPING_USER: [
    "shipping:read",
    "shipping:capture_proof",
    "order:read",
    "order:update",
  ],

  // Assigned funding applications, eligible invoices, financing workflow actions.
  FACTORING_USER: [
    "factoring:inquire",
    "factoring:approve_credit",
    "factoring:fund",
    "invoice:read",
    "invoice:factor",
  ],

  // ORGANIZATION administrator. Platform-level powers are deliberately
  // withheld: those belong to the existing "Platform Admin" role.
  ADMIN_USER: [
    "admin:read",
    "user:read",
    "user:create",
    "user:update",
    "audit:read",
    "report:read",
    "order:read",
    "order:approve",
    "supplier:read",
  ],

  // Supplier operations. Included because support@hotelsvendors.com is also
  // at zero grants.
  SUPPLIER_USER: [
    "product:read",
    "product:create",
    "product:update",
    "order:read",
    "quote:submit",
    "invoice:read",
    "invoice:submit",
    "invoice:submit_eta",
  ],
};

interface PlannedGrant {
  roleId: string;
  roleName: string;
  tenantId: string | null;
  permissionId: string;
  code: string;
}

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const allRoles = process.argv.includes("--all-roles");

  const codes = [...new Set(Object.values(GRANTS).flat())];

  const permissions = await prisma.permission.findMany({
    where: { code: { in: codes } },
    select: { id: true, code: true },
  });
  const permissionIdByCode = new Map(permissions.map((p) => [p.code, p.id]));

  const unknown = codes.filter((code) => !permissionIdByCode.has(code));
  if (unknown.length > 0) {
    throw new Error(`Permission codes missing from catalog: ${unknown.join(", ")}`);
  }

  const roles = await prisma.role.findMany({
    where: { name: { in: Object.keys(GRANTS) } },
    select: { id: true, name: true, tenantId: true, deletedAt: true },
  });

  const liveRoles = roles.filter((role) => role.deletedAt === null);

  const grantCounts = await prisma.rolePermission.groupBy({
    by: ["roleId"],
    where: { roleId: { in: liveRoles.map((role) => role.id) } },
    _count: { roleId: true },
  });
  const countByRoleId = new Map(grantCounts.map((row) => [row.roleId, row._count.roleId]));

  const targetIds = new Set(
    (allRoles ? liveRoles : liveRoles.filter((role) => (countByRoleId.get(role.id) ?? 0) === 0)).map(
      (role) => role.id,
    ),
  );
  const targets = liveRoles.filter((role) => targetIds.has(role.id));
  const skipped = liveRoles.filter((role) => !targetIds.has(role.id));

  const plan: PlannedGrant[] = [];
  for (const role of targets) {
    for (const code of GRANTS[role.name] ?? []) {
      const permissionId = permissionIdByCode.get(code);
      if (!permissionId) continue;
      plan.push({
        roleId: role.id,
        roleName: role.name,
        tenantId: role.tenantId,
        permissionId,
        code,
      });
    }
  }

  console.log("────────────────────────────────────────");
  console.log(`Mode           : ${apply ? "APPLY (writes)" : "DRY RUN (no writes)"}`);
  console.log(`Scope          : ${allRoles ? "ALL matching roles" : "zero-permission roles only"}`);
  console.log(`Roles matched  : ${liveRoles.length}`);
  console.log(`Roles targeted : ${targets.length}`);
  console.log(`Roles skipped  : ${skipped.length}`);
  console.log(`Grants to add  : ${plan.length}`);
  console.log("────────────────────────────────────────");

  for (const name of Object.keys(GRANTS)) {
    const matched = liveRoles.filter((role) => role.name === name).length;
    const targeted = targets.filter((role) => role.name === name).length;
    console.log(`  ${name.padEnd(15)} ${targeted}/${matched} targeted`);
  }

  console.log("\nPlanned grants:");
  for (const row of plan) {
    console.log(`  + ${row.roleName.padEnd(15)} (${row.tenantId ?? "global"})  <-  ${row.code}`);
  }

  if (skipped.length > 0) {
    console.log("\nSkipped — already have grants, left untouched:");
    for (const role of skipped) {
      const count = countByRoleId.get(role.id) ?? 0;
      console.log(`  ~ ${role.name.padEnd(15)} (${role.tenantId ?? "global"})  has ${count} grant(s)`);
    }
  }

  if (!apply) {
    console.log("\nDry run complete. No writes. Re-run with --apply to write.");
    return;
  }

  if (plan.length === 0) {
    console.log("\nNothing to add. No writes.");
    return;
  }

  await prisma.$transaction(
    plan.map((row) =>
      prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: row.roleId, permissionId: row.permissionId },
        },
        update: {},
        create: { roleId: row.roleId, permissionId: row.permissionId },
      }),
    ),
  );

  console.log(`\nApplied ${plan.length} grant(s) across ${targets.length} role(s).`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
