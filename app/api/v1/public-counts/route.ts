import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Public aggregate counts for the homepage evidence block.
 *
 * Counts only, read from the live database at request time:
 * - products: active, non-deleted catalogue products;
 * - suppliersWithStock: distinct suppliers holding stock on those products;
 * - areas: distinct catalogue categories present on those products.
 * No row-level data leaves this route.
 */
export async function GET() {
  const where = { deletedAt: null, status: "ACTIVE" as const };
  const [products, suppliers, areas] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.groupBy({
      by: ["supplierId"],
      where: { ...where, stockQuantity: { gt: 0 } },
    }),
    prisma.product.groupBy({ by: ["category"], where }),
  ]);

  return NextResponse.json(
    {
      products,
      suppliersWithStock: suppliers.length,
      areas: areas.length,
      readAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
