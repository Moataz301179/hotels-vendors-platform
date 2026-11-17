import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { buildParLevelSuggestions, type DeliveryLine, type ProductMeta } from "@/lib/procurement/par-levels";

const WINDOW_DAYS = 90;

/**
 * Weekly requisition suggestions for a hotel: products whose recorded delivery
 * cycle says they are due. Read-only; the hotel converts them into sealed
 * requirements through the existing marketplace flow.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000);
  const hotelScope = actor.hotelId
    ? { tenantId: actor.tenantId, hotelId: actor.hotelId }
    : { tenantId: actor.tenantId };

  const orders = await prisma.order.findMany({
    where: { ...hotelScope, deletedAt: null, status: "DELIVERED", updatedAt: { gte: since } },
    select: { updatedAt: true, items: { select: { productId: true, quantity: true } } },
    orderBy: { updatedAt: "asc" },
  });

  const lines: DeliveryLine[] = [];
  for (const order of orders) {
    for (const item of order.items) {
      lines.push({ productId: item.productId, quantity: item.quantity, deliveredAt: order.updatedAt });
    }
  }

  const productIds = [...new Set(lines.map((line) => line.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, deletedAt: null, status: "ACTIVE" },
    select: { id: true, name: true, sku: true, category: true, unitOfMeasure: true, reorderQty: true, images: true },
  });
  const meta = new Map<string, ProductMeta>(products.map((product) => [product.id, {
    id: product.id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    unitOfMeasure: product.unitOfMeasure,
    reorderQty: product.reorderQty,
    images: safeImages(product.images),
  }]));

  const suggestions = buildParLevelSuggestions(lines, meta);
  return NextResponse.json({
    suggestions,
    summary: {
      consideredProducts: productIds.length,
      dueNow: suggestions.length,
      basis: `Derived from ${orders.length} delivered orders in the last ${WINDOW_DAYS} days. A product is suggested only after two recorded deliveries establish a cycle.`,
    },
  });
}

function safeImages(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}
