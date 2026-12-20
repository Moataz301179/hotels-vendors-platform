import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

const createSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().finite().positive().max(1_000_000_000),
  unitOfMeasure: z.string().trim().max(80).default("piece"),
  reason: z.enum(["SPOILAGE","EXPIRED","BREAKAGE","QUALITY","OVERPRODUCTION","CONTAMINATION","OTHER"]),
  notes: z.string().trim().max(2000).optional(),
  photoFileId: z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/).optional(),
  capturedAt: z.string().datetime().optional(),
}).strict();

const receivingRoles = ["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"];

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL" || !receivingRoles.includes(actor.role)) {
    return NextResponse.json({ error: "WASTAGE_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:update");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "WASTAGE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "WASTAGE_PAYLOAD_INVALID" }, { status: 400 });

  const hotel = await prisma.hotel.findFirst({
    where: { tenantId: actor.tenantId, deletedAt: null, status: "ACTIVE", ...(actor.hotelId ? { id: actor.hotelId } : {}) },
    select: { id: true },
  });
  if (!hotel) return NextResponse.json({ error: "HOTEL_NOT_FOUND" }, { status: 404 });

  // Wastage is hotel-owned operational evidence, not a catalogue write. A hotel
  // may record stock obtained from a supplier, so Product.tenantId is not the
  // hotel tenant. Prove the product is in this hotel's tenant, has a recorded
  // inventory snapshot for that tenant, or appears on one of its real orders.
  const product = await prisma.product.findFirst({
    where: {
      id: parsed.data.productId,
      deletedAt: null,
      status: "ACTIVE",
      OR: [
        { tenantId: actor.tenantId },
        { inventorySnapshots: { some: { tenantId: actor.tenantId, deletedAt: null } } },
        { orderItems: { some: { order: { tenantId: actor.tenantId, deletedAt: null }, deletedAt: null } } },
      ],
    },
    select: { id: true },
  });
  if (!product) return NextResponse.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 });

  if (parsed.data.photoFileId) {
    const photo = await prisma.receiptEvidenceFile.findFirst({
      where: { id: parsed.data.photoFileId, tenantId: actor.tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!photo) return NextResponse.json({ error: "WASTAGE_PHOTO_NOT_FOUND", detail: "The referenced photo does not belong to the authenticated tenant." }, { status: 404 });
  }

  const capturedAt = parsed.data.capturedAt ? new Date(parsed.data.capturedAt) : new Date();
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.wastageRecord.create({
      data: {
        tenantId: actor.tenantId,
        hotelId: hotel.id,
        productId: parsed.data.productId,
        quantity: parsed.data.quantity as unknown as number,
        unitOfMeasure: parsed.data.unitOfMeasure,
        reason: parsed.data.reason,
        notes: parsed.data.notes ?? null,
        photoFileId: parsed.data.photoFileId ?? null,
        capturedAt,
        submittedById: actor.id,
      },
      select: { id: true, quantity: true, reason: true, capturedAt: true, status: true },
    });
    await appendAuditEntry({
      entityName: "PRODUCT",
      entityId: parsed.data.productId,
      actionType: "CREATED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        event: "WASTAGE_RECORDED",
        wastageId: row.id,
        productId: parsed.data.productId,
        quantity: Number(parsed.data.quantity),
        unitOfMeasure: parsed.data.unitOfMeasure,
        reason: parsed.data.reason,
        photoFileId: parsed.data.photoFileId ?? null,
        capturedAt: capturedAt.toISOString(),
      },
    }, tx);
    return row;
  });

  return NextResponse.json({ wastage: created, message: "Wastage recorded and awaiting review." }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL" || !receivingRoles.includes(actor.role)) {
    return NextResponse.json({ error: "WASTAGE_ROLE_REQUIRED" }, { status: 403 });
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "WASTAGE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const rows = await prisma.wastageRecord.findMany({
    where: { tenantId: actor.tenantId, ...(actor.hotelId ? { hotelId: actor.hotelId } : {}), deletedAt: null },
    orderBy: { capturedAt: "desc" },
    take: 50,
    select: { id: true, productId: true, quantity: true, unitOfMeasure: true, reason: true, capturedAt: true, status: true, photoFileId: true },
  });
  return NextResponse.json({ wastage: rows }, { headers: { "Cache-Control": "private, no-store" } });
}
