import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { createHash } from 'node:crypto';

/**
 * Supplier stock rows, as validated on the stock screen.
 *
 * The row carries both prices, because a stock row without a price cannot
 * produce a priced catalogue entry. The buffer rule is enforced here as well as
 * on the screen, so a row that fails it cannot be stored by calling the API.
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
  creditPrice: z.number().finite().positive().max(10000000),
  cashPrice: z.number().finite().min(0).max(10000000),
  remarks: z.string().max(500).nullish(),
  capturedAt: z.string().datetime().optional(),
});

const stockUploadSchema = z.object({
  items: z.array(stockUploadItemSchema).min(1).max(1000),
  source: z.enum(["EXCEL", "CSV", "JSON", "MANUAL"]).default("EXCEL"),
  notes: z.string().max(1000).optional(),
  mode: z.enum(['PREVIEW','CONFIRM']).default('CONFIRM'),
  expectedPreviewHash: z.string().length(64).optional(),
});

function previewHash(data:{items:unknown[];source:string;notes?:string}) {
  return createHash('sha256').update(JSON.stringify({items:data.items,source:data.source,notes:data.notes??null})).digest('hex');
}

function validateRows(items:z.infer<typeof stockUploadItemSchema>[]) {
  const seen=new Set<string>();
  return items.map((item,index)=>{
    const bufferBps=item.creditPrice>0?Math.round(((item.creditPrice-item.cashPrice)/item.creditPrice)*10000):0;
    const errors:string[]=[];
    if(seen.has(item.supplierSku)) errors.push('DUPLICATE_SUPPLIER_SKU_IN_UPLOAD');
    seen.add(item.supplierSku);
    if(bufferBps<MINIMUM_BUFFER_BPS) errors.push(`Cash price is ${(bufferBps/100).toFixed(bufferBps%100===0?0:1)}% below credit price, needs at least 8%`);
    return {row:index+2,sku:item.sku,supplierSku:item.supplierSku,quantity:item.quantity,bufferBps,valid:errors.length===0,errors};
  });
}

async function supplierScope() {
  const actor = await getActor();
  if (!actor) return { error: NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 }) };
  if (actor.platformRole !== "SUPPLIER") return { error: NextResponse.json({ error: "SUPPLIER_ROLE_REQUIRED" }, { status: 403 }) };
  if (!actor.supplierId) return { error: NextResponse.json({ error: "SUPPLIER_PROFILE_NOT_FOUND" }, { status: 403 }) };
  const supplier = await prisma.supplier.findFirst({
    where: { id: actor.supplierId, tenantId: actor.tenantId, deletedAt: null },
    select: { id: true, tenantId: true, name: true, isVerified: true },
  });
  if (!supplier) return { error: NextResponse.json({ error: "SUPPLIER_NOT_FOUND_OR_ACCESS_DENIED" }, { status: 404 }) };
  return { actor, supplier };
}

export async function POST(request: Request) {
  const scope = await supplierScope();
  if ("error" in scope) return scope.error;
  const { actor, supplier } = scope;

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 }); }
  const parsed = stockUploadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_FAILED", rowErrors: parsed.error.issues.map(issue=>({row:typeof issue.path[1]==='number'?issue.path[1]+2:null,field:issue.path.slice(2).join('.'),error:issue.code})) }, { status: 400 });
  const data = parsed.data;
  const rows=validateRows(data.items);
  const hash=previewHash(data);
  if(data.mode==='PREVIEW') return NextResponse.json({previewHash:hash,valid:rows.filter(row=>row.valid).length,invalid:rows.filter(row=>!row.valid).length,rows,errors:rows.filter(row=>!row.valid)}, {headers:{'Cache-Control':'private, no-store'}});
  if(data.source!=='MANUAL'&&data.expectedPreviewHash!==hash) return NextResponse.json({error:'STOCK_PREVIEW_CONFIRMATION_REQUIRED',previewHash:hash},{status:409});
  const invalidSkus=new Set(rows.filter(row=>!row.valid).map(row=>row.supplierSku));

  const saved: Array<{ sku: string; supplierSku: string; quantity: number; creditPrice: number; cashPrice: number; bufferBps: number; stockId: string; created: boolean }> = [];
  const errors: Array<{ sku: string; error: string }> = [];

  for (const item of data.items) {
    const bufferBps = item.creditPrice > 0 ? Math.round(((item.creditPrice - item.cashPrice) / item.creditPrice) * 10000) : 0;
    if (invalidSkus.has(item.supplierSku)) {
      const failure=rows.find(row=>row.supplierSku===item.supplierSku);
      errors.push({ sku: item.sku, error: failure?.errors.join(',')||'ROW_REJECTED' });
      continue;
    }
    try {
      const existing = await prisma.supplierStock.findFirst({ where: { tenantId: supplier.tenantId, supplierSku: item.supplierSku }, select: { id: true } });
      const payload = {
        tenantId: supplier.tenantId,
        supplierId: supplier.id,
        sku: item.sku,
        supplierSku: item.supplierSku,
        barcode: item.barcode ?? null,
        gtin: item.gtin ?? null,
        unspsc: item.unspsc ?? null,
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
      saved.push({ sku: item.sku, supplierSku: item.supplierSku, quantity: item.quantity, creditPrice: item.creditPrice, cashPrice: item.cashPrice, bufferBps, stockId: stock.id, created: !existing });
      await appendAuditEntry({
        entityName: "SUPPLIER_STOCK",
        entityId: stock.id,
        actionType: existing ? "UPDATED" : "CREATED",
        tenantId: supplier.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { event: "SUPPLIER_STOCK_UPLOADED", sku: item.sku, quantity: item.quantity, creditPrice: item.creditPrice, cashPrice: item.cashPrice, bufferBps, location: item.location, source: data.source, notes: data.notes },
      });
    } catch (err) {
      errors.push({ sku: item.sku, error: err instanceof Error ? err.message : "UNKNOWN" });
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
  const scope = await supplierScope();
  if ("error" in scope) return scope.error;
  const { supplier } = scope;

  const inventory = await prisma.supplierStock.findMany({
    where: { tenantId: supplier.tenantId, supplierId: supplier.id, deletedAt: null },
    orderBy: { capturedAt: "desc" },
    select: {
      id: true, sku: true, supplierSku: true, barcode: true, gtin: true, unspsc: true,
      size: true, batch: true, expiry: true, quantity: true, unitOfMeasure: true, location: true,
      creditPrice: true, cashPrice: true, bufferBps: true, remarks: true, source: true, status: true, capturedAt: true,
    },
  });
  const skus=[...new Set(inventory.map(entry=>entry.sku))];
  const products=skus.length?await prisma.product.findMany({where:{supplierId:supplier.id,sku:{in:skus},deletedAt:null},select:{sku:true,name:true}}):[];
  const productNameBySku=new Map(products.map(product=>[product.sku,product.name]));

  return NextResponse.json({
    supplierId: supplier.id,
    count: inventory.length,
    inventory: inventory.map((entry) => ({
      stockId: entry.id,
      productName: productNameBySku.get(entry.sku) ?? null,
      sku: entry.sku,
      supplierSku: entry.supplierSku,
      barcode: entry.barcode,
      gtin: entry.gtin,
      unspsc: entry.unspsc,
      size: entry.size,
      batch: entry.batch,
      expiry: entry.expiry,
      quantity: entry.quantity,
      unitOfMeasure: entry.unitOfMeasure,
      location: entry.location,
      creditPrice: entry.creditPrice ? Number(entry.creditPrice) : null,
      cashPrice: entry.cashPrice ? Number(entry.cashPrice) : null,
      bufferBps: entry.bufferBps,
      remarks: entry.remarks,
      source: entry.source,
      status: entry.status,
      capturedAt: entry.capturedAt.toISOString(),
    })),
  });
}
