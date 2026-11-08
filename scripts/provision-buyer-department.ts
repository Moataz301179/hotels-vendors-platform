/**
 * Provision a real hotel buyer so the purchasing journey can run end-to-end.
 *
 * Without a department + category grants, /api/v2/catalog returns early with
 * `{ products: [], accessControlled: true }` — the buyer sees nothing no matter
 * how good the catalogue is. This creates the minimum authorization structure.
 *
 * Idempotent: safe to re-run (upsert by tenantId+code, skip existing grants).
 *
 * Usage:
 *   npx tsx scripts/provision-buyer-department.ts            # dry run
 *   npx tsx scripts/provision-buyer-department.ts --apply    # write
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const BUYER_EMAIL = 'hotelsvendors@gmail.com';
const DEPARTMENT_NAME = 'Food & Beverage Procurement';
const DEPARTMENT_CODE = 'FNB-PROC';
const GRANTED_CATEGORIES = ['F_AND_B', 'CONSUMABLES', 'GUEST_SUPPLIES', 'FFE', 'SERVICES'] as const;

async function main() {
  const apply = process.argv.includes('--apply');
  console.log(`mode: ${apply ? 'APPLY' : 'DRY RUN (pass --apply to write)'}\n`);

  const user = await prisma.user.findFirst({
    where: { email: BUYER_EMAIL },
    select: { id: true, email: true, platformRole: true, tenantId: true, departmentId: true },
  });

  if (!user) {
    console.error(`No user found for ${BUYER_EMAIL}. Refusing to continue.`);
    process.exit(1);
  }
  console.log(`buyer         : ${user.email} (${user.id})`);
  console.log(`tenant        : ${user.tenantId}`);
  console.log(`current dept  : ${user.departmentId ?? 'none — this is why the catalogue is empty'}\n`);

  // Resolve (or describe) the department.
  let department = await prisma.department.findFirst({
    where: { tenantId: user.tenantId, code: DEPARTMENT_CODE, deletedAt: null },
    select: { id: true, name: true, code: true },
  });

  if (!department) {
    console.log(`department    : would CREATE "${DEPARTMENT_NAME}" (${DEPARTMENT_CODE})`);
    if (apply) {
      department = await prisma.department.create({
        data: { tenantId: user.tenantId, name: DEPARTMENT_NAME, code: DEPARTMENT_CODE, isActive: true },
        select: { id: true, name: true, code: true },
      });
      console.log(`department    : CREATED ${department.id}`);
    }
  } else {
    console.log(`department    : exists ${department.id} (${department.name})`);
  }

  // Category grants — the gate that filters the catalogue by department.
  if (department) {
    for (const category of GRANTED_CATEGORIES) {
      const existing = await prisma.departmentCategoryAccess.findFirst({
        where: { departmentId: department.id, category },
        select: { id: true, revokedAt: true },
      });
      if (existing && !existing.revokedAt) {
        console.log(`grant         : ${category} already active`);
        continue;
      }
      if (existing && existing.revokedAt) {
        console.log(`grant         : ${category} was revoked — would reinstate`);
        if (apply) {
          await prisma.departmentCategoryAccess.update({
            where: { id: existing.id },
            data: { revokedAt: null, revokedById: null },
          });
          console.log(`grant         : ${category} REINSTATED`);
        }
        continue;
      }
      console.log(`grant         : ${category} would be granted`);
      if (apply) {
        await prisma.departmentCategoryAccess.create({
          data: { departmentId: department.id, category, createdById: user.id },
        });
        console.log(`grant         : ${category} GRANTED`);
      }
    }

    // Assign the buyer so getActor() returns a departmentId.
    if (user.departmentId === department.id) {
      console.log(`assignment    : buyer already in department`);
    } else {
      console.log(`assignment    : would assign buyer → ${department.id}`);
      if (apply) {
        await prisma.user.update({ where: { id: user.id }, data: { departmentId: department.id } });
        console.log(`assignment    : ASSIGNED`);
      }
    }
  }

  console.log(`\nNext: npx tsx scripts/verify-buyer-catalog.ts`);
}

main()
  .catch((e) => { console.error('FAILED:', e instanceof Error ? e.message : e); process.exit(1); })
  .finally(() => prisma.$disconnect());
