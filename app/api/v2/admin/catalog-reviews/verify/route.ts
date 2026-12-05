import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { productImage } from '@/lib/catalog/owned-product-media';
import { checkSourceEvidence } from '@/lib/catalog/source-evidence-check';

/**
 * Fetch the supplier's source page and image and report what came back.
 * Read-only: this changes nothing and publishes nothing. A failed check is a
 * fact for the reviewer, not a refusal.
 */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor || actor.platformRole !== 'ADMIN') return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });

  const parsed = z.object({ productId: z.string().min(1) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'PRODUCT_ID_REQUIRED' }, { status: 400 });

  const product = await prisma.product.findFirst({
    where: { id: parsed.data.productId, source: 'MANUAL', sourceProvider: 'SUPPLIER_SUBMISSION', status: 'INACTIVE', deletedAt: null },
    select: { id: true, name: true, sku: true, images: true, sourceKey: true, supplier: { select: { website: true } } },
  });
  if (!product) return NextResponse.json({ error: 'PENDING_CATALOG_ITEM_NOT_FOUND' }, { status: 404 });

  const imageUrl = productImage(product.images);
  if (!imageUrl || !product.sourceKey) return NextResponse.json({ error: 'PRODUCT_EVIDENCE_INCOMPLETE' }, { status: 409 });

  const verification = await checkSourceEvidence({
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    sourceUrl: product.sourceKey,
    imageUrl,
    supplierWebsite: product.supplier.website,
  });

  return NextResponse.json({ verification });
}
