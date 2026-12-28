import { NextResponse } from "next/server";
import { z } from "zod";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { prisma } from "@/lib/prisma";
import { findPropertyForActor } from "@/lib/requirements/plan";

const propertyUpdateSchema = z.object({
  name: z.string().trim().min(2, "Property name must be at least two characters.").max(160).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  governorate: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().max(300).optional(),
  roomCount: z.number().int().min(1).max(20_000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update." });

/** Update a property the actor may reach (for example its recorded room count). */
export async function PATCH(request: Request, { params }: { params: Promise<{ propertyId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const parsed = propertyUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PROPERTY_INPUT", issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) }, { status: 400 });
  }
  const property = await findPropertyForActor(actor, (await params).propertyId);
  if (!property) return NextResponse.json({ error: "PROPERTY_NOT_FOUND" }, { status: 404 });
  const input = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.property.update({
      where: { id: property.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.governorate !== undefined ? { governorate: input.governorate } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.roomCount !== undefined ? { roomCount: input.roomCount } : {}),
      },
      select: { id: true, name: true, city: true, roomCount: true },
    });
    await appendAuditEntry({
      entityName: "HOTEL", entityId: property.hotelId, actionType: "UPDATED", tenantId: property.tenantId,
      actorId: actor.id, actorRole: actor.platformRole,
      changes: { kind: "PROPERTY_UPDATED", propertyId: property.id, fields: Object.keys(input), roomCount: input.roomCount ?? null },
    }, tx);
    return row;
  }, { isolationLevel: "RepeatableRead" });
  return NextResponse.json({ property: updated }, { headers: { "Cache-Control": "private, no-store" } });
}
