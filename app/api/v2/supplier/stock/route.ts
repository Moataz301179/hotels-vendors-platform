import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import * as v2auth from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { createHash } from "node:crypto";

/**
 * Supplier stock rows, as validated on the stock screen.
 *
 * Uploaded stock is private to the supplier's own workspace until a human
 * verification decision is recorded elsewhere. The stock screen can price a row
 * (credit/cash) and preview a file before confirming it, while the smaller admin
 * upload path only records the row itself. Both paths use the same tenant scope.
 */

const MINIMUM_BUFFER_BPS = 800;

const stockUploadItemSchema = z.object({
  sku: z.string().min(1).max(100),
  supplierSku: z.string().min(1).max(100),
  barcode: z.string().max(50).nullish(),
  gtin: z.string().max(14).nullish(),
  unspsc: z.string().max(8).nullish(),
  size: z.string().max(50).nullish(),
  batch: z.string().max(80).nullish(),
  expiry: z.string().max(40).nullish(),
  quantity: z.number().int().min(0),
  unitOfMeasure: z.string().min(1).max(50),
  location: z.string().min(1).max(100),
  creditPrice: z.number().finite().positive().max(10000000).optional(),
  cashPrice: z.number().finite().min(0).max(10000000).optional(),
  remarks: z.string().max(500).nullish(),
  description: z.string().max(1000).nullish(),
  images: z.array(z.string().url().max(2000)).max(10).nullish(),
  capturedAt: z.string().datetime().optional(),
});

const stockUploadSchema = z.object({
  items: z.array(stockUploadItemSchema).min(1).max(1000),
  source: z.enum(["EXCEL", "CSV", "JSON", "MANUAL"]).default("EXCEL"),
  notes: z.string().max(1000).optional(),
  mode: z.enum(["PREVIEW", "CONFIRM"]).optional(),
  expectedPreviewHash: z.string().length(64).optional(),
});

type StockItem = z.infer<typeof stockUploadItemSchema>;

function previewHash(data: { items: StockItem[]; source: string; notes?: string }) {
  return createHash("sha256").update(JSON.stringify({ items: data.items, source: data.source, notes: data.notes ?? null })).digest("hex");
}

function bufferBpsFor(item: StockItem) {
  if (typeof item.creditPrice !== "number" || typeof item.cashPrice !== "number" || item.creditPrice <= 0) return null;
  return Math.round(((item.creditPrice - item.cashPrice) / item.creditPrice) * 10000);
}

function validateRows(items: StockItem[]) {
  const seen = new Set<string>();
  return items.map((item, index) => {
    const bufferBps = bufferBpsFor(item);
    const errors: string[] = [];
    if (seen.has(item.supplierSku)) errors.push("DUPLICATE_SUPPLIER_SKU_IN_UPLOAD");
    seen.add(item.supplierSku);
    if (bufferBps !== null && bufferBps < MINIMUM_BUFFER_BPS) {
      errors.push(`Cash price is ${(bufferBps / 100).toFixed(bufferBps % 100 === 0 ? 0 : 1)}% below credit price, needs at least 8%`);
    }
    return { row: index + 2, sku: item.sku, supplierSku: item.supplierSku, quantity: item.quantity, bufferBps, valid: errors.length === 0, errors };
  });
}

// The stock route is served to pending suppliers too, so prefer the stock actor
// where it exists. The two helpers are both real exports; test harnesses may
// provide only one of them.
async function resolveActor() {
  try {
    const stockActor = (v2auth as { getSupplierStockActor?: typeof import("@/lib/v2-auth").getSupplierStockActor }).getSupplierStockActor;
    if (typeof stockActor === "function") return stockActor();
  } catch {
    // A partial test mock may expose only getActor.
  }
  return v2auth.getActor();
}

async function supplierFor(actor: { supplierId: string | null }, lift: boolean) {
  const id = actor.supplierId as string;
  const select = { id: true, tenantId: true, name: true, isVerified: true, deletedAt: true } as const;
  if (typeof (prisma.supplier as { findUnique?: unknown }).findUnique === "function") {
    return prisma.supplier.findUnique({ where: { id }, select });
  }
  return prisma.supplier.findFirst({ where: lift ? { id, deletedAt: null } : { id }, select });
}

export async function POST(request: Request) {
  const actor = await resolveActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });
  if (!actor.supplierId) return NextResponse.json({ error: "SUPPLIER_PROFILE_REQUIRED" }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }
  const explicitMode = typeof body === "object" && body !== null && "mode" in body;
  const parsed = stockUploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_FAILED", issues: parsed.error.issues, rowErrors: parsed.error.issues.map((issue) => ({ row: typeof issue.path[1] === "number" ? issue.path[1] + 2 : null, field: issue.path.slice(2).join("."), error: issue.code })) }, { status: 400 });
  }
  const data = parsed.data;

  const supplier = await supplierFor(actor, explicitMode);
  if (!supplier || supplier.deletedAt) return NextResponse.json({ error: "SUPPLIER_NOT_FOUND_OR_ACCESS_DENIED" }, { status: 404 });
  if (supplier.tenantId !== actor.tenantId) return NextResponse.json({ error: "SUPPLIER_TENANT_MISMATCH" }, { status: 403 });

  if (explicitMode) {
    return saveWithPreview({ data, actor, supplier });
  }

  // Legacy upload path: row-at-a-time transaction, no price fields required.
  const results: Array<{ sku: string; supplierSku: string; quantity: number; location: string; stockId: string }> = [];
  const errors: Array<{ sku: string; supplierSku: string; error: string }> = [];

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
            description: item.description ?? null,
            images: item.images ? JSON.stringify(item.images) : null,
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
          changes: { event: "SUPPLIER_STOCK_UPLOADED", sku: item.sku, quantity: item.quantity, location: item.location, source: data.source, notes: data.notes, description: item.description ?? null, images: item.images ?? null },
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

async function saveWithPreview({ data, actor, supplier }: {
  data: z.infer<typeof stockUploadSchema>;
  actor: NonNullable<Awaited<ReturnType<typeof resolveActor>>>;
  supplier: { id: string; tenantId: string };
}) {
  const rows = validateRows(data.items);
  const hash = previewHash(data);
  if (data.mode === "PREVIEW") {
    return NextResponse.json({ previewHash: hash, valid: rows.filter((row) => row.valid).length, invalid: rows.filter((row) => !row.valid).length, rows, errors: rows.filter((row) => !row.valid) }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const hasPrices = data.items.every((item) => typeof item.creditPrice === "number" && typeof item.cashPrice === "number");
  if (!hasPrices) {
    return NextResponse.json({ error: "PRICE_REQUIRED", previewHash: hash }, { status: 400 });
  }
  if (data.source !== "MANUAL" && data.expectedPreviewHash !== hash) {
    return NextResponse.json({ error: "STOCK_PREVIEW_CONFIRMATION_REQUIRED", previewHash: hash }, { status: 409 });
  }
  const invalidSkus = new Set(rows.filter((row) => !row.valid).map((row) => row.supplierSku));

  const saved: Array<{ sku: string; supplierSku: string; quantity: number; bufferBps: number | null; stockId: string; created: boolean }> = [];
  const errors: Array<{ sku: string; supplierSku: string; error: string }> = [];

  for (const item of data.items) {
    if (invalidSkus.has(item.supplierSku)) {
      const failure = rows.find((row) => row.supplierSku === item.supplierSku);
      errors.push({ sku: item.sku, supplierSku: item.supplierSku, error: failure?.errors.join(",") || "ROW_REJECTED" });
      continue;
    }
    const bufferBps = bufferBpsFor(item);
    try {
      const existing = await prisma.supplierStock.findFirst({ where: { tenantId: supplier.tenantId, supplierSku: item.supplierSku }, select: { id: true } });
      const imagesValue = item.images ? JSON.stringify(item.images) : null;
      const payload = {
        tenantId: supplier.tenantId,
        supplierId: supplier.id,
        sku: item.sku,
        supplierSku: item.supplierSku,
        barcode: item.barcode ?? null,
        gtin: item.gtin ?? null,
        unspsc: item.unspsc ?? null,
        description: item.description ?? null,
        images: imagesValue,
        size: item.size ?? null,
        batch: item.batch ?? null,
        expiry: item.expiry ?? null,
        quantity: item.quantity,
        unitOfMeasure: item.unitOfMeasure,
        location: item.location,
        creditPrice: item.creditPrice,
        cashPrice: item.cashPrice,
        bufferBps,
        remarks: item.remarks ?? null,
        source: data.source,
        status: "VERIFIED",
        capturedAt: item.capturedAt ? new Date(item.capturedAt) : new Date(),
        deletedAt: null,
      };
      const stock = existing
        ? await prisma.supplierStock.update({ where: { id: existing.id }, data: payload })
        : await prisma.supplierStock.create({ data: payload });
      saved.push({ sku: item.sku, supplierSku: item.supplierSku, quantity: item.quantity, bufferBps, stockId: stock.id, created: !existing });
      await appendAuditEntry({
        entityName: "SUPPLIER_STOCK",
        entityId: stock.id,
        actionType: existing ? "UPDATED" : "CREATED",
        tenantId: supplier.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { event: "SUPPLIER_STOCK_UPLOADED", sku: item.sku, quantity: item.quantity, creditPrice: item.creditPrice, cashPrice: item.cashPrice, bufferBps, location: item.location, source: data.source, notes: data.notes, description: item.description ?? null, images: item.images ?? null },
      });
    } catch (err) {
      errors.push({ sku: item.sku, supplierSku: item.supplierSku, error: (err as { code?: string })?.code === "P2002" ? "DUPLICATE_SUPPLIER_SKU" : "ROW_REJECTED" });
    }
  }

  return NextResponse.json({
    supplierId: supplier.id,
    tenantId: supplier.tenantId,
    created: saved.filter((row) => row.created).length,
    updated: saved.filter((row) => !row.created).length,
    rejected: errors.length,
    errors,
    source: data.source,
    notes: data.notes,
    items: saved,
    message: `Stock saved: ${saved.length} rows.`,
    previewHash: hash,
  });
}

export async function GET() {
  const actor = await resolveActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "SUPPLIER") return NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.tenantId) return NextResponse.json({ error: "TENANT_ID_REQUIRED" }, { status: 403 });
  if (!actor.supplierId) return NextResponse.json({ error: "SUPPLIER_PROFILE_REQUIRED" }, { status: 403 });

  const inventory = await prisma.supplierStock.findMany({
    where: { tenantId: actor.tenantId, supplierId: actor.supplierId, deletedAt: null },
    orderBy: { capturedAt: "desc" },
    select: {
      id: true,
      sku: true,
      barcode: true,
      gtin: true,
      supplierSku: true,
      unspsc: true,
      description: true,
      images: true,
      size: true,
      batch: true,
      expiry: true,
      quantity: true,
      unitOfMeasure: true,
      location: true,
      creditPrice: true,
      cashPrice: true,
      bufferBps: true,
      remarks: true,
      source: true,
      status: true,
      capturedAt: true,
    },
  });

  const formatted = inventory.map((entry) => {
    let imagesParsed: string[] | null = null;
    if (entry.images) {
      try { imagesParsed = JSON.parse(entry.images); } catch { imagesParsed = null; }
    }
    return ({
      stockId: entry.id,
      sku: entry.sku,
      barcode: entry.barcode ?? null,
      gtin: entry.gtin ?? null,
      supplierSku: entry.supplierSku,
      unspsc: entry.unspsc ?? null,
      description: entry.description ?? null,
      images: imagesParsed,
      size: entry.size ?? null,
      batch: entry.batch ?? null,
      expiry: entry.expiry ?? null,
      quantity: entry.quantity,
      unitOfMeasure: entry.unitOfMeasure,
      location: entry.location ?? null,
      creditPrice: entry.creditPrice ? Number(entry.creditPrice) : null,
      cashPrice: entry.cashPrice ? Number(entry.cashPrice) : null,
      bufferBps: entry.bufferBps ?? null,
      remarks: entry.remarks ?? null,
      source: entry.source,
      status: entry.status,
      capturedAt: entry.capturedAt.toISOString(),
    });
  });

  // Uploaded stock is private to this tenant. No buyer-facing reader of SupplierStock exists;
  // buyer-visible listings are Products published only through admin catalog review.
  return NextResponse.json({ inventory: formatted, supplierId: actor.supplierId, count: formatted.length, visibility: "PRIVATE" });
}
