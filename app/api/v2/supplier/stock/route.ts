import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSupplierStockActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const stockUploadItemSchema = z.object({
  sku: z.string().min(1).max(100),
  barcode: z.string().max(50).optional(),
  gtin: z.string().max(14).optional(),
  unspsc: z.string().max(8).optional(),
  supplierSku: z.string().min(1).max(100),
  quantity: z.number().int().min(0),
  unitOfMeasure: z.string().min(1).max(50),
  location: z.string().min(1).max(100),
  remarks: z.string().max(500).optional(),
  capturedAt: z.string().datetime().optional(),
});

const stockUploadSchema = z.object({
  items: z.array(stockUploadItemSchema).min(1).max(1000),
  source: z.enum(["EXCEL", "CSV", "JSON", "MANUAL"]).default("EXCEL"),
  notes: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const actor = await getSupplierStockActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await (await import('@/lib/auth/eligibility')).requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }

  const parsed = stockUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues }, { status: 400 });
  }
  const data = parsed.data;

  if (!actor.supplierId) return NextResponse.json({ error: "SUPPLIER_PROFILE_REQUIRED" }, { status: 403 });
  const supplier = await prisma.supplier.findUnique({ where: { id: actor.supplierId }, select: { id: true, tenantId: true, name: true, deletedAt: true } });
  if (!supplier || supplier.deletedAt) return NextResponse.json({ error: "SUPPLIER_NOT_FOUND_OR_ACCESS_DENIED" }, { status: 404 });
  if (supplier.tenantId !== actor.tenantId) return NextResponse.json({ error: "SUPPLIER_TENANT_MISMATCH" }, { status: 403 });

  const results = [];
  const errors = [];

  for (const item of data.items) {
    try {
      const stock = await prisma.$transaction(async (tx) => {
        const created = await tx.supplierStock.create({
          data: {
            tenantId: actor.tenantId!,
            supplierId: supplier.id,
            productId: null,
            sku: item.sku,
            barcode: item.barcode ?? null,
            gtin: item.gtin ?? null,
            supplierSku: item.supplierSku,
            unspsc: item.unspsc ?? null,
            quantity: item.quantity,
            unitOfMeasure: item.unitOfMeasure,
            location: item.location,
            remarks: item.remarks ?? null,
            source: data.source,
            status: "SUBMITTED",
            capturedAt: item.capturedAt ? new Date(item.capturedAt) : new Date(),
          },
        });
        await appendAuditEntry({
          entityName: "SUPPLIER_STOCK",
          entityId: created.id,
          actionType: "CREATED",
          tenantId: actor.tenantId!,
          actorId: actor.id,
          actorRole: actor.platformRole,
          changes: { event: "SUPPLIER_STOCK_UPLOADED", sku: item.sku, quantity: item.quantity, location: item.location, source: data.source, notes: data.notes },
        }, tx);
        return created;
      });
      results.push({ sku: item.sku, supplierSku: item.supplierSku, quantity: item.quantity, location: item.location, stockId: stock.id });
    } catch (err) {
      errors.push({ sku: item.sku, supplierSku: item.supplierSku, error: (err as { code?: string })?.code === "P2002" ? "DUPLICATE_SUPPLIER_SKU" : "ROW_REJECTED" });
    }
  }

  return NextResponse.json({
    supplierId: supplier.id,
    tenantId: actor.tenantId,
    created: results.length,
    errors,
    source: data.source,
    notes: data.notes,
    items: results,
    message: errors.length ? `${results.length} saved, ${errors.length} rejected.` : `${results.length} saved.`,
  });
}

export async function GET(request: Request) {
  const actor = await getSupplierStockActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await (await import('@/lib/auth/eligibility')).requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });

  if (!actor.supplierId) return NextResponse.json({ error: "SUPPLIER_PROFILE_REQUIRED" }, { status: 403 });
  const tenantId = actor.tenantId;
  const supplierId = actor.supplierId;

  const inventory = await prisma.supplierStock.findMany({
    where: { tenantId, supplierId, deletedAt: null },
    orderBy: { capturedAt: "desc" },
    select: {
      id: true,
      sku: true,
      barcode: true,
      gtin: true,
      supplierSku: true,
      unspsc: true,
      quantity: true,
      unitOfMeasure: true,
      location: true,
      remarks: true,
      source: true,
      status: true,
      capturedAt: true,
    },
  });

  const formatted = inventory.map((entry) => ({
    stockId: entry.id,
    sku: entry.sku,
    barcode: entry.barcode ?? null,
    gtin: entry.gtin ?? null,
    supplierSku: entry.supplierSku,
    unspsc: entry.unspsc ?? null,
    quantity: entry.quantity,
    unitOfMeasure: entry.unitOfMeasure,
    location: entry.location ?? null,
    remarks: entry.remarks ?? null,
    source: entry.source,
    status: entry.status,
    capturedAt: entry.capturedAt.toISOString(),
  }));

  // Uploaded stock is private to this tenant. No buyer-facing reader of SupplierStock exists;
  // buyer-visible listings are Products published only through admin catalog review.
  return NextResponse.json({ inventory: formatted, supplierId, visibility: "PRIVATE" });
}
