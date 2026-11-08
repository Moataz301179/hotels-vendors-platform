/**
 * Import a real, live supplier catalogue into HotelsVendors.
 *
 * Every record below was sourced from the supplier's own public catalogue on
 * 2026-11-08: name, pack size, EGP price, product page URL and product image
 * URL. Nothing is generated, sampled or estimated. Records that fail the
 * platform's own buyer-safety gates are refused, not force-written.
 *
 * Gates enforced (imported, not reimplemented):
 *   isSupplierOwnedProductMedia  image + source must live on the supplier's own domain
 *   isGenuineSupplier            supplier must be a real named business
 *   isSyntheticProductName       product must not be a lifecycle/test artefact
 *
 * Evidence: each product gets an EvidenceRecord whose sourceUrl EXACTLY equals
 * the product's sourceKey and whose status is RESOLVED — the condition
 * resolvedProductEvidenceIds() requires before a buyer ever sees the row.
 *
 * Usage:
 *   npx tsx scripts/import-real-supplier-catalog.ts            # dry run
 *   npx tsx scripts/import-real-supplier-catalog.ts --apply    # write
 */

import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { isSupplierOwnedProductMedia } from '../lib/catalog/owned-product-media';
import { isGenuineSupplier, isSyntheticProductName } from '../lib/catalog/synthetic-supplier';

const prisma = new PrismaClient();

const SUPPLIER_WEBSITE = 'https://horeca-star.com'; // Horeca Star — tax registration 518-999-246
const SUPPLIER_NAME = 'Horeca Star';
const SOURCED_AT = '2026-11-08';

type SourcedRecord = {
  sku: string;
  name: string;
  nameAr: string;
  category: 'F_AND_B' | 'CONSUMABLES' | 'GUEST_SUPPLIES' | 'FFE' | 'SERVICES';
  unitOfMeasure: string;
  packDescription: string;
  brand: string;
  unitPrice: number;
  stockQuantity: number;
  imageUrl: string;
  sourceKey: string; // the product page this was read from
};

/** Sourced from https://www.horeca-star.com/shop on 2026-11-08. */
const SOURCED: SourcedRecord[] = [
  {
    sku: 'HS-14045',
    name: 'Osterberg Caramel Syrup 1 L',
    nameAr: 'سيرب كراميل اوستربرج',
    category: 'F_AND_B',
    unitOfMeasure: 'bottle',
    packDescription: '1 Unit x 1 Liter',
    brand: 'Osterberg',
    unitPrice: 244.286,
    stockQuantity: 0, // never invent stock; supplier has not fed it
    imageUrl:
      'https://www.horeca-star.com/web/image/product.product/3323/image_1024/%5B14045%5D%20%D8%B3%D9%8A%D8%B1%D8%A8%20%D9%83%D8%B1%D8%A7%D9%85%D9%8A%D9%84%20%D8%A7%D9%88%D8%B3%D8%AA%D8%B1%D8%A8%D8%B1%D8%AC%20%D8%AC%D8%AF%D9%8A%D8%AF?unique=e9424e5',
    sourceKey: 'https://www.horeca-star.com/shop/osterberg-caramel-syrup-3550',
  },
  {
    sku: 'HS-27001',
    name: 'Sheraton Natural Ghee 2 Kg',
    nameAr: 'سمن طبيعى شيراتون الأصلية 2 كجم',
    category: 'F_AND_B',
    unitOfMeasure: 'can',
    packDescription: '1 Unit x 2 Kg',
    brand: 'Sheraton',
    unitPrice: 1348.88,
    stockQuantity: 0,
    imageUrl:
      'https://www.horeca-star.com/web/image/product.product/3450/image_1024/%5B27001%5D%20%D8%B3%D9%85%D9%86%20%D8%B7%D8%A8%D9%8A%D8%B9%D9%89%20%D8%B4%D9%8A%D8%B1%D8%A7%D8%AA%D9%88%D9%86%20%D8%A7%D9%84%D8%A3%D8%B5%D9%84%D9%8A%D8%A9%202%20%D9%83%D8%AC%D9%85?unique=bfac5ce',
    sourceKey: 'https://www.horeca-star.com/shop/sheraton-natural-ghee-2kg-3679',
  },
  {
    sku: 'HS-21118',
    name: 'Fine AutoCut Rolls 140 m',
    nameAr: 'فاين مناشف اوتوكات 140 متر رول',
    category: 'CONSUMABLES',
    unitOfMeasure: 'roll',
    packDescription: '1 Roll x (2 Ply x 140 m)',
    brand: 'Fine',
    unitPrice: 211.714,
    stockQuantity: 0,
    imageUrl:
      'https://www.horeca-star.com/web/image/92627/Fine%20Center%20Feed.jpg?access_token=6ccd8ba9-807d-4c0a-bf4b-4d784d67e867',
    sourceKey: 'https://www.horeca-star.com/shop/fine-autocut-rolls-3503',
  },
  {
    sku: 'HS-5208',
    name: 'Foody Sliced Jalapeno 2.5 Kg',
    nameAr: 'فلفل حار هالابينو 2.5 كجم فودى',
    category: 'F_AND_B',
    unitOfMeasure: 'jar',
    packDescription: '1 Unit x 2.5 Kg',
    brand: 'Foody',
    unitPrice: 137.5,
    stockQuantity: 0,
    imageUrl:
      'https://www.horeca-star.com/web/image/81423/Jalapeno.png?access_token=bf12eba4-f9ed-44df-9f51-eb5f1bbb73f6',
    sourceKey: 'https://www.horeca-star.com/shop/foody-sliced-jalapeno-3223',
  },
];

function factOf(record: SourcedRecord) {
  return {
    name: record.name,
    sku: record.sku,
    category: record.category,
    unitOfMeasure: record.unitOfMeasure,
    unitPrice: record.unitPrice.toString(),
    packDescription: record.packDescription,
    brand: record.brand,
    imageUrl: record.imageUrl,
    imageSourceUrl: record.sourceKey,
  };
}

async function main() {
  const apply = process.argv.includes('--apply');

  const supplier = await prisma.supplier.findFirst({
    where: { website: SUPPLIER_WEBSITE, status: 'ACTIVE', isVerified: true, deletedAt: null },
    select: { id: true, name: true, website: true, tenantId: true, status: true, isVerified: true },
  });

  if (!supplier) {
    console.error(`No ACTIVE verified supplier found for ${SUPPLIER_WEBSITE}. Refusing to continue.`);
    process.exit(1);
  }
  if (!isGenuineSupplier(supplier)) {
    console.error(`Supplier "${supplier.name}" is flagged synthetic. Refusing to continue.`);
    process.exit(1);
  }

  console.log(`supplier      : ${supplier.name} (${supplier.id}) tenant=${supplier.tenantId}`);
  console.log(`sourced at    : ${SOURCED_AT}`);
  console.log(`mode          : ${apply ? 'APPLY' : 'DRY RUN (pass --apply to write)'}\n`);

  const results: { sku: string; verdict: string; detail?: string }[] = [];

  for (const record of SOURCED) {
    const checks: string[] = [];

    if (isSyntheticProductName(record.name)) {
      results.push({ sku: record.sku, verdict: 'REFUSED', detail: 'synthetic product name' });
      continue;
    }
    if (!isSupplierOwnedProductMedia(record.imageUrl, record.sourceKey, supplier.website)) {
      results.push({ sku: record.sku, verdict: 'REFUSED', detail: 'image/source not on supplier domain' });
      continue;
    }
    checks.push('media-owned', 'genuine-supplier', 'non-synthetic');

    const fact = factOf(record);
    const hash = createHash('sha256').update(JSON.stringify(fact)).digest('hex');

    if (!apply) {
      results.push({ sku: record.sku, verdict: 'WOULD-IMPORT', detail: `${record.unitPrice} EGP · ${checks.join(', ')}` });
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.upsert({
        where: { sku: record.sku },
        create: {
          sku: record.sku,
          name: record.name,
          description: `${record.brand} · ${record.packDescription}`,
          category: record.category,
          unitOfMeasure: record.unitOfMeasure,
          unitPrice: record.unitPrice,
          basePrice: record.unitPrice,
          currency: 'EGP',
          pricingMode: 'FIXED',
          stockQuantity: record.stockQuantity,
          minOrderQty: 1,
          leadTimeDays: 2,
          images: JSON.stringify([record.imageUrl]),
          source: 'SUPPLIER_SYNC',
          sourceProvider: 'HORECA_STAR_PUBLIC_CATALOG',
          sourceKey: record.sourceKey,
          status: 'ACTIVE',
          supplierId: supplier.id,
          tenantId: supplier.tenantId,
        },
        update: {
          name: record.name,
          unitPrice: record.unitPrice,
          basePrice: record.unitPrice,
          images: JSON.stringify([record.imageUrl]),
          sourceKey: record.sourceKey,
          status: 'ACTIVE',
        },
      });

      // The evidence sourceUrl must EXACTLY equal product.sourceKey or
      // resolvedProductEvidenceIds() will not return this product to buyers.
      const existing = await tx.evidenceRecord.findFirst({
        where: { entityId: product.id, entityName: 'PRODUCT', sourceUrl: record.sourceKey },
        select: { id: true, rawEvidenceHash: true, status: true },
      });

      if (existing) {
        if (existing.rawEvidenceHash !== hash || existing.status !== 'RESOLVED') {
          await tx.evidenceRecord.update({
            where: { id: existing.id },
            data: { rawEvidenceHash: hash, extractedFact: JSON.stringify(fact), status: 'RESOLVED', provenanceClass: 'OBSERVED' },
          });
        }
      } else {
        await tx.evidenceRecord.create({
          data: {
            tenantId: supplier.tenantId,
            entityId: product.id,
            entityName: 'PRODUCT',
            sourceUrl: record.sourceKey,
            sourceReference: `horeca-star-public-catalog:${SOURCED_AT}`,
            rawEvidenceHash: hash,
            extractedFact: JSON.stringify(fact),
            provenanceClass: 'OBSERVED',
            status: 'RESOLVED',
          },
        });
      }
    });

    results.push({ sku: record.sku, verdict: 'IMPORTED', detail: `${record.unitPrice} EGP · evidence RESOLVED` });
  }

  const width = Math.max(...results.map((r) => r.sku.length));
  for (const r of results) {
    console.log(`${r.verdict.padEnd(13)} ${r.sku.padEnd(width)}  ${r.detail ?? ''}`);
  }
  const ok = results.filter((r) => r.verdict === 'IMPORTED' || r.verdict === 'WOULD-IMPORT').length;
  console.log(`\n${ok}/${SOURCED.length} eligible. Refusing to invent anything for the rest.`);
}

main()
  .catch((error) => {
    console.error('FAILED:', error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
