import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

function validateBarcode(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v && v.length <= 14 ? v : null;
}

/**
 * HOVIN sense: resolve a scanned barcode/gtin against the caller's tenant order items.
 * Returns the matching order item and the temperature requirement if any.
 * Read-only; no state change. Temperature capture is recorded separately in GRN variance.
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const barcode = validateBarcode(new URL(request.url).searchParams.get("barcode"));
  if (!barcode) return NextResponse.json({ error: "INVALID_BARCODE" }, { status: 400 });

  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "HOVIN_READ_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  // Resolve product by barcode or GTIN scoped to the caller's tenant
  const product = await prisma.product.findFirst({
    where: {
      tenantId: actor.tenantId,
      deletedAt: null,
      OR: [
        { barcode, deletedAt: null },
        { gtin: barcode, deletedAt: null },
        { productVariations: { some: { barcode, deletedAt: null, isActive: true } } },
      ],
    },
    select: { id: true, name: true, sku: true, unitOfMeasure: true, temperatureReq: true },
  });

  if (!product) return NextResponse.json({ error: "BARCODE_NOT_FOUND", barcode }, { status: 404 });

  // Find active order items containing this product (no supplier/price exposure)
  const orderItems = await prisma.orderItem.findMany({
    where: {
      productId: product.id,
      deletedAt: null,
      order: { tenantId: actor.tenantId, deletedAt: null, status: { in: ["CONFIRMED", "IN_TRANSIT", "DELIVERED"] } },
    },
    select: { id: true, orderId: true, quantity: true, receivedQuantity: true, order: { select: { id: true, orderNumber: true } } },
    take: 5,
  });

  const pending = orderItems
    .map(i => ({ ...i, remaining: Math.max(0, i.quantity - (i.receivedQuantity ?? 0)) }))
    .filter(i => i.remaining > 0);

  return NextResponse.json({
    barcode,
    product,
    pendingOrders: pending.map(i => ({ orderId: i.order.id, orderNumber: i.order.orderNumber, remaining: i.remaining })),
    temperatureRequirement: product.temperatureReq,
    captureRule: "Temperature capture goes through GRN variance; HOVIN reads the requirement only.",
  });
}