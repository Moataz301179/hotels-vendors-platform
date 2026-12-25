import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireHovinActor } from "@/lib/mobile/auth";
import { buildParLevelSuggestions, type DeliveryLine, type ProductMeta } from "@/lib/procurement/par-levels";
import { mobileRateLimit } from "@/lib/mobile/rate-limit";

const WINDOW_DAYS = 90;
const BUYER_ROLES = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK", "PURCHASING_MANAGER"];

/**
 * "Due for reorder" for the phone: the same par-level engine the web uses,
 * read-only, hotel-scoped. The suggestion arithmetic ships as basis text so
 * the phone never shows a number it cannot explain.
 */
export async function GET(request: Request) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  if (actor.platformRole !== "HOTEL" || !BUYER_ROLES.includes(actor.role)) {
    return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000);
  const scope = actor.hotelId ? { tenantId: actor.tenantId, hotelId: actor.hotelId } : { tenantId: actor.tenantId };

  const orders = await prisma.order.findMany({
    where: { ...scope, deletedAt: null, status: "DELIVERED", updatedAt: { gte: since } },
    select: { updatedAt: true, items: { select: { productId: true, quantity: true } } },
    orderBy: { updatedAt: "asc" },
  });

  const lines: DeliveryLine[] = [];
  for (const order of orders) {
    for (const item of order.items) lines.push({ productId: item.productId, quantity: item.quantity, deliveredAt: order.updatedAt });
  }
  const productIds = [...new Set(lines.map((line) => line.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, deletedAt: null, status: "ACTIVE" },
    select: { id: true, name: true, sku: true, category: true, unitOfMeasure: true, reorderQty: true, images: true },
  });
  const meta = new Map<string, ProductMeta>(products.map((product) => {
    let firstImage: string | null = null;
    try {
      const parsed = JSON.parse(product.images ?? "[]");
      if (Array.isArray(parsed) && typeof parsed[0] === "string") firstImage = parsed[0];
    } catch { firstImage = null; }
    return [product.id, {
      id: product.id, name: product.name, sku: product.sku, category: product.category,
      unitOfMeasure: product.unitOfMeasure, reorderQty: product.reorderQty,
      images: firstImage ? [firstImage] : [],
    }];
  }));

  const suggestions = buildParLevelSuggestions(lines, meta).slice(0, 6).map((suggestion) => ({
    productId: suggestion.product.id,
    name: suggestion.product.name,
    sku: suggestion.product.sku,
    unit: suggestion.product.unitOfMeasure,
    image: suggestion.product.images[0] ?? null,
    quantity: suggestion.suggestedQuantity,
    confidence: suggestion.confidence,
    basis: suggestion.basis,
  }));

  return NextResponse.json({
    suggestions,
    note: "Computed from this hotel's delivered orders in the last 90 days. A product appears only after two recorded deliveries establish a cycle.",
  });
}
