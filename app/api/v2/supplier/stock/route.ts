import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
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
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }

  const parsed = stockUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues }, { status: 400 });
  }
  const data = parsed.data;

  const supplier = await prisma.supplier.findUnique({ where: { id: actor.id }, select: { id: true, tenantId: true, name: true } });
  if (!supplier) return NextResponse.json({ error: "SUPPLIER_NOT_FOUND_OR_ACCESS_DENIED" }, { status: 404 });
  if (supplier.tenantId !== actor.tenantId) return NextResponse.json({ error: "SUPPLIER_TENANT_MISMATCH" }, { status: 403 });

  const results = [];
  const errors = [];

  for (const item of data.items) {
    try {
      const stock = await prisma.supplierStock.create({
        data: {
          tenantId: actor.tenantId,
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
          status: "VERIFIED",
          capturedAt: item.capturedAt ? new Date(item.capturedAt) : new Date(),
        },
      });
      results.push({
        sku: item.sku,
        supplierSku: item.supplierSku,
        quantity: item.quantity,
        location: item.location,
        stockId: stock.id,
      });

      await appendAuditEntry({
        entityName: "SUPPLIER_STOCK",
        entityId: stock.id,
        actionType: "CREATED",
        tenantId: actor.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { event: "SUPPLIER_STOCK_UPLOADED", sku: item.sku, quantity: item.quantity, location: item.location, source: data.source, notes: data.notes },
      });
    } catch (err) {
      errors.push({ sku: item.sku, error: err instanceof Error ? err.message : "UNKNOWN" });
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
    message: `Stock uploaded successfully: ${results.length} records.`,
  });
}

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const tenantId = actor.tenantId;
  const supplierId = actor.id;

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

  return NextResponse.json({ inventory: formatted, supplierId });
}
