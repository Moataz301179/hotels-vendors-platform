import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { operatingCategory } from "@/lib/directory/operating-category";

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "product:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "PRODUCT_READ_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const products = await prisma.product.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: { category: true, supplierId: true, sku: true, barcode: true, gtin: true, unspsc: true, "supplierSku": true },
  });

  const groups: Record<string, { covered: number; suppliers: Set<string>; codes: { sku: number; barcode: number; gtin: number; unspsc: number; supplierSku: number } }> = {};
  for (const product of products) {
    const area = operatingCategory(product.category);
    const g = groups[area.group] ?? (groups[area.group] = { covered: 0, suppliers: new Set(), codes: { sku: 0, barcode: 0, gtin: 0, unspsc: 0, supplierSku: 0 } });
    g.covered += 1;
    g.suppliers.add(product.supplierId);
    if (product.sku) g.codes.sku += 1;
    if (product.barcode) g.codes.barcode += 1;
    if (product.gtin) g.codes.gtin += 1;
    if (product.unspsc) g.codes.unspsc += 1;
    if (product["supplierSku"]) g.codes.supplierSku += 1;
  }

  const ALL_GROUPS = [
    "Restaurants & bars",
    "Housekeeping & laundry",
    "Guest rooms & amenities",
    "Engineering & maintenance",
    "Furniture, fixtures & outdoor",
    "Hotel services",
    "Safety & compliance",
    "Hotel technology",
    "Uniforms & workwear",
  ];

  return NextResponse.json({
    groups: ALL_GROUPS.map((name) => {
      const g = groups[name] ?? { covered: 0, suppliers: new Set(), codes: { sku: 0, barcode: 0, gtin: 0, unspsc: 0, supplierSku: 0 } };
      return {
        group: name,
        covered: g.covered,
        supplierCount: g.suppliers.size,
        codes: g.codes,
        status: g.covered > 0 ? "covered" : "missing",
      };
    }),
    totals: {
      products: products.length,
      suppliers: new Set(products.map(p => p.supplierId)).size,
      barcodes: products.filter(p => p.barcode).length,
      gtins: products.filter(p => p.gtin).length,
      unspsc: products.filter(p => p.unspsc).length,
      supplierSkus: products.filter(p => p["supplierSku"]).length,
    },
  });
}