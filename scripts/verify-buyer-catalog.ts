/**
 * Verify that /api/v2/catalog would actually return products to a buyer.
 * Replays the route's real gate chain against the database, in order, and
 * reports exactly which gate each product fails at.
 *
 * Usage: npx tsx scripts/verify-buyer-catalog.ts
 */

import { PrismaClient } from '@prisma/client';
import { resolvedProductEvidenceIds } from '../lib/catalog/resolved-product-evidence';
import { isGenuineSupplier, isSyntheticProductName } from '../lib/catalog/synthetic-supplier';
import { isSupplierOwnedProductMedia, productImage } from '../lib/catalog/owned-product-media';

const prisma = new PrismaClient();

async function main() {
  const grants = await prisma.departmentCategoryAccess.findMany({
    where: { revokedAt: null },
    select: { departmentId: true, category: true },
  });
  const allowed = [...new Set(grants.map((g) => g.category))];
  console.log(`1. department grants      : ${allowed.length ? allowed.join(', ') : 'NONE — buyer sees nothing'}`);
  if (grants.length) console.log(`   grant rows             : ${grants.map((g) => `${g.departmentId}→${g.category}`).join(', ')}`);

  const products = await prisma.product.findMany({
    where: {
      category: { in: allowed },
      status: 'ACTIVE',
      deletedAt: null,
      source: { not: 'FIXTURE' },
      supplier: { status: 'ACTIVE', isVerified: true, deletedAt: null },
    },
    select: {
      id: true, sku: true, name: true, category: true, unitOfMeasure: true, unitPrice: true,
      status: true, source: true, sourceKey: true, images: true,
      supplier: { select: { name: true, website: true, status: true, isVerified: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  console.log(`2. base query matches      : ${products.length}`);

  const eligibleIds = await resolvedProductEvidenceIds(prisma, products);
  console.log(`3. with RESOLVED evidence  : ${eligibleIds.size}`);

  const rows = products.map((p) => {
    const gates: string[] = [];
    if (!eligibleIds.has(p.id)) gates.push('evidence');
    if (!isGenuineSupplier(p.supplier)) gates.push('synthetic-supplier');
    if (isSyntheticProductName(p.name)) gates.push('synthetic-name');
    const image = productImage(p.images);
    if (!image || !isSupplierOwnedProductMedia(image, p.sourceKey ?? '', p.supplier.website)) gates.push('media-not-owned');
    return { p, gates, image };
  });

  console.log(`4. after all gates         : ${rows.filter((r) => !r.gates.length).length}\n`);

  const width = Math.max(...rows.map((r) => r.p.sku.length));
  for (const r of rows) {
    const verdict = r.gates.length ? `BLOCKED (${r.gates.join(', ')})` : 'VISIBLE TO BUYER';
    console.log(
      `${verdict.padEnd(28)} ${r.p.sku.padEnd(width)}  ${r.p.name} · ${r.p.unitPrice ?? 'no price'} EGP · ${r.p.supplier.name}`,
    );
  }

  const visible = rows.filter((r) => !r.gates.length);
  console.log(`\nRESULT: ${visible.length} product(s) would render in the buyer catalogue.`);
}

main()
  .catch((e) => { console.error('FAILED:', e instanceof Error ? e.message : e); process.exit(1); })
  .finally(() => prisma.$disconnect());
