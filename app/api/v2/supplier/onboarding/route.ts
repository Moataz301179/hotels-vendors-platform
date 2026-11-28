import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const onboardingSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(200),
  city: z.string().min(1).max(100),
  governorate: z.string().min(1).max(100),
  taxId: z.string().min(1).max(50),
  categories: z.array(z.string().min(1).max(100)).min(1).max(50),
  products: z.array(z.object({
    name: z.string().min(1).max(300),
    sku: z.string().min(1).max(100),
    category: z.string().min(1).max(100),
    unitOfMeasure: z.string().min(1).max(50),
    unitPrice: z.number().min(0),
    description: z.string().max(500).optional(),
    images: z.array(z.string().url().max(2000)).optional(),
    barcode: z.string().max(100).optional(),
    gtin: z.string().max(14).optional(),
    unspsc: z.string().max(8).optional(),
  })).min(1).max(500),
});

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const templates = await prisma.$queryRaw`
    SELECT id, name, "createdAt" FROM "Supplier"
    WHERE "deletedAt" IS NULL
    ORDER BY "createdAt" DESC
    LIMIT 20
  `;
  return NextResponse.json({ suppliers: templates });
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues }, { status: 400 });

  const data = parsed.data;

  // Create or find supplier
  let supplier = await prisma.supplier.findUnique({ where: { email: data.email.toLowerCase() } });
  if (!supplier) {
    supplier = await prisma.supplier.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        city: data.city,
        governorate: data.governorate,
        taxId: data.taxId,
        status: "ACTIVE",
        isVerified: true,
        priceFeedConsentStatus: "GRANTED",
        priceFeedConsentedAt: new Date(),
        tenantId: actor.tenantId,
      },
    });
    await appendAuditEntry({
      entityName: "SUPPLIER",
      entityId: supplier.id,
      actionType: "CREATED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      changes: { name: data.name, email: data.email, city: data.city, governorate: data.governorate },
    });
  }

  // Create or update products with 5-code stack
  let created = 0, updated = 0;
  for (const item of data.products) {
    let product = await prisma.product.findUnique({ where: { sku: item.sku } });
    if (product) {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          name: item.name,
          category: item.category as any,
          unitOfMeasure: item.unitOfMeasure,
          unitPrice: item.unitPrice,
          basePrice: item.unitPrice,
          pricingMode: "FIXED",
          description: item.description ?? null,
          images: item.images ? JSON.stringify(item.images) : null,
          barcode: item.barcode ?? null,
          gtin: item.gtin ?? null,
          supplierSku: item.sku,
          unspsc: item.unspsc ?? null,
          supplierId: supplier.id,
        },
      });
      updated += 1;
    } else {
      product = await prisma.product.create({
        data: {
          sku: item.sku,
          name: item.name,
          category: item.category as any,
          unitOfMeasure: item.unitOfMeasure,
          unitPrice: item.unitPrice,
          basePrice: item.unitPrice,
          pricingMode: "FIXED",
          description: item.description ?? null,
          images: item.images ? JSON.stringify(item.images) : null,
          barcode: item.barcode ?? null,
          gtin: item.gtin ?? null,
          supplierSku: item.sku,
          unspsc: item.unspsc ?? null,
          supplierId: supplier.id,
          tenantId: actor.tenantId,
          status: "ACTIVE",
          source: "SUPPLIER_SYNC",
          sourceProvider: "onboarding",
          sourceKey: data.email,
        },
      });
      created += 1;
      await appendAuditEntry({
        entityName: "Product",
        entityId: product.id,
        actionType: "CREATED",
        tenantId: actor.tenantId,
        actorId: actor.id,
        changes: { sku: item.sku, name: item.name, supplierId: supplier.id, barcode: item.barcode ?? null },
      });
    }
  }

  return NextResponse.json({ supplierId: supplier.id, created, updated, supplier: { id: supplier.id, name: data.name, email: data.email } });
}