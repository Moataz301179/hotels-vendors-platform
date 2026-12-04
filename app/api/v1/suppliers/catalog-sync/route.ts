/**
 * /api/v1/suppliers/catalog-sync
 * REST / Webhook ingestion endpoint. External supplier ERPs push live catalog
 * batches; server normalizes → AI-enriches → idempotent DB upsert.
 *
 * POST  { providerKey, supplierId, products: ScrapedProduct[] }
 */

import { NextRequest } from "next/server";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { enrichProduct, upsertCatalog } from "@/lib/ingestion/ingest";

export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "product:update");
  const body = await request.json();

  const supplierId = (body.supplierId as string) || "";
  const sourceId = (body.providerKey as string) || "erp-sync";
  const raw = Array.isArray(body.products) ? (body.products as Record<string, unknown>[]) : [];

  if (!supplierId) return error("supplierId is required", 400);
  if (raw.length === 0) return error("products[] must not be empty", 400);
  if (raw.length > 1000) return error("Batch too large (max 1000). Send in chunks.", 400);

  // Resolve the supplier and enforce tenant ownership (G1)
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true, tenantId: true, name: true } });
  if (!supplier) return error("Supplier not found", 404);
  if (auth.platformRole !== "ADMIN" && supplier.tenantId !== auth.tenantId) {
    return error("Forbidden: cross-tenant supplier sync denied", 403);
  }
  const tenantId = supplier.tenantId || auth.tenantId;

  // Normalize + AI enrich
  const enriched = raw.map((p) =>
    enrichProduct(
      {
        title: String(p.title || p.name || ""),
        category: typeof p.category === "string" ? p.category : undefined,
        unit: typeof p.unit === "string" ? p.unit : typeof p.unitOfMeasure === "string" ? p.unitOfMeasure : undefined,
        priceEGP: Number(p.priceEGP ?? p.unitPrice ?? 0),
        imageURL: typeof p.imageURL === "string" ? p.imageURL : typeof p.images === "string" ? p.images : undefined,
        sku: typeof p.sku === "string" ? p.sku : typeof p.skuCode === "string" ? p.skuCode : undefined,
        supplierName: supplier.name,
      },
      tenantId
    )
  ).filter((p) => p.title && p.unitPrice > 0);

  // Re-review: if critical fields change on already public ACTIVE products, move to PENDING_REVIEW.
  const existing = await prisma.product.findMany({ where: { supplierId: supplier.id, tenantId, status: "ACTIVE", isPublicReady: true }, select: { id:true, sku:true, name:true, unitPrice:true, imageUrl:true, unit:true } });
  const bySku = new Map(existing.filter(e=>e.sku).map(e=>[String(e.sku), e]));
  const criticalReReviewIds: string[] = [];
  for (const p of enriched) {
    const sku = p.sku || `${sourceId}-${p.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
    const ex = bySku.get(sku);
    if (!ex) continue;
    const changed = ex.name !== p.title || Number(ex.unitPrice) !== Number(p.unitPrice) || (ex.imageUrl || "") !== (p.imageUrl || "") || ex.unit !== p.unit;
    if (changed) criticalReReviewIds.push(ex.id);
  }
  if (criticalReReviewIds.length) {
    await prisma.product.updateMany({ where: { id: { in: criticalReReviewIds } }, data: { status: "PENDING_REVIEW", isPublicReady: false, publicationStatus: "PENDING_REVIEW", publishedAt: null } });
  }

  const result = await upsertCatalog(enriched, tenantId, sourceId, supplier.id);

  return success({
    providerKey: sourceId,
    supplierId,
    supplierName: supplier.name,
    received: raw.length,
    reReviewQueued: criticalReReviewIds.length,
    ...result,
    message: `Synced ${result.created} new + ${result.updated} updated products from ${sourceId}. ${criticalReReviewIds.length} public product(s) moved to PENDING_REVIEW due critical changes.`,
  }, 201);
});
