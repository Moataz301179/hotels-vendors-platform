import { NextResponse } from "next/server";
import { z } from "zod";
import { getActor } from "@/lib/v2-auth";
import { propertiesForActor } from "@/lib/requirements/plan";
import { hasHotelScope } from "@/lib/tenant/property-scope";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { prisma } from "@/lib/prisma";

const propertyCreateSchema = z.object({
  name: z.string().trim().min(2, "Property name is required.").max(160),
  city: z.string().trim().min(1, "City is required.").max(100),
  governorate: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().max(300).optional(),
  roomCount: z.number().int().min(1).max(20_000).optional(),
});

/** Add a property to the signed-in hotel organisation. */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL") return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  if (!hasHotelScope(actor)) {
    return NextResponse.json(
      {
        error: "PROPERTY_SCOPE_REQUIRED",
        detail: "A hotel role without a property binding cannot create properties. Only OWNER or REGIONAL_GM is authorised for multi-property access.",
      },
      { status: 403 },
    );
  }
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create");
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 });
    throw error;
  }
  const parsed = propertyCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PROPERTY_INPUT", issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) }, { status: 400 });
  }
  let hotel: { id: string } | null = null;
  if (actor.hotelId) {
    // A bound actor keeps its exact tenant-scoped target. Never widen to another
    // hotel in the tenant if the bound hotel is missing.
    hotel = await prisma.hotel.findFirst({
      where: { tenantId: actor.tenantId, id: actor.hotelId, deletedAt: null },
      select: { id: true },
    });
    if (!hotel) {
      return NextResponse.json(
        {
          error: "HOTEL_PROFILE_REQUIRED",
          detail: "The hotel profile bound to this account is unavailable in this organisation. Ask an administrator to relink your account or restore the hotel profile.",
        },
        { status: 409 },
      );
    }
  } else {
    // An authorised unbound portfolio actor may create under the tenant's only
    // ACTIVE hotel. Zero or multiple active hotels are ambiguous, so fail closed
    // instead of selecting an arbitrary row.
    const hotels = await prisma.hotel.findMany({
      where: { tenantId: actor.tenantId, status: "ACTIVE", deletedAt: null },
      select: { id: true },
      orderBy: { id: "asc" },
      take: 2,
    });
    if (hotels.length === 0) {
      return NextResponse.json(
        {
          error: "HOTEL_PROFILE_REQUIRED",
          detail: "No active hotel profile is linked to this organisation. Complete the organisation profile before adding a property.",
        },
        { status: 409 },
      );
    }
    if (hotels.length > 1) {
      return NextResponse.json(
        {
          error: "HOTEL_PROFILE_AMBIGUOUS",
          detail: "Multiple active hotel profiles exist for this organisation. Ask an administrator to bind your account to a specific hotel or resolve the duplicate profiles before adding a property.",
        },
        { status: 409 },
      );
    }
    hotel = hotels[0];
  }
  const input = parsed.data;
  const property = await prisma.$transaction(async (tx) => {
    const created = await tx.property.create({
      data: {
        tenantId: actor.tenantId, hotelId: hotel.id, name: input.name,
        address: input.address || input.city, city: input.city, governorate: input.governorate || input.city,
        roomCount: input.roomCount ?? null,
      },
      select: { id: true, name: true, city: true, roomCount: true },
    });
    await appendAuditEntry({
      entityName: "HOTEL", entityId: hotel.id, actionType: "UPDATED", tenantId: actor.tenantId,
      actorId: actor.id, actorRole: actor.platformRole,
      changes: { kind: "PROPERTY_CREATED", propertyId: created.id, name: created.name, city: created.city, roomCount: created.roomCount },
    }, tx);
    return created;
  }, { isolationLevel: "RepeatableRead" });
  return NextResponse.json({ property }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}

/**
 * Read-only list of the canonical Property rows the authenticated actor may act on.
 * Same id space as POST /api/v2/properties and /properties/[propertyId]/*.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ properties: [] }, { headers: { "Cache-Control": "private, no-store" } });
  try {
    const properties = await propertiesForActor(actor);
    return NextResponse.json({
      properties: properties.map((property) => ({ id: property.id, name: property.name, city: property.city, roomCount: property.roomCount })),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[properties] propertiesForActor failed:", error);
    return NextResponse.json({ error: "PROPERTIES_UNAVAILABLE" }, { status: 500 });
  }
}
