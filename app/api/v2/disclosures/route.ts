import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';

/**
 * List disclosures for the tenant (optionally filtered by hotel, type, signed status).
 * GET /api/v2/disclosures?type=&signed=&hotelId=
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const signed = searchParams.get("signed"); // "true"|"false"
  const hotelId = searchParams.get("hotelId");

  const where: Record<string, unknown> = { tenantId: actor.tenantId, deletedAt: null };
  if (type) where.type = String(type);
  if (signed !== undefined) where.isSigned = signed === "true";
  if (hotelId) where.hotelId = String(hotelId);

  const disclosures = await prisma.disclosure.findMany({
    where,
    select: {
      id: true,
      title: true,
      titleAr: true,
      type: true,
      isSigned: true,
      signedBy: true,
      signedAt: true,
      relatedEntityType: true,
      relatedEntityId: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ disclosures, count: disclosures.length });
}

/**
 * Create / update a disclosure (admin only).
 * POST /api/v2/disclosures
 */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { hotelId, type, title, titleAr, content, contentAr, relatedEntityType, relatedEntityId, isSigned } = body;
  if (!type || !title) {
    return NextResponse.json({ error: "MISSING_FIELDS: type, title required" }, { status: 400 });
  }

  const disclosure = await prisma.disclosure.create({
    data: {
      tenantId: actor.tenantId,
      hotelId: hotelId ? String(hotelId) : null,
      type: String(type),
      title: String(title),
      titleAr: titleAr ? String(titleAr) : null,
      content: typeof content === "string" ? content : "",
      contentAr: typeof contentAr === "string" ? contentAr : null,
      relatedEntityType: relatedEntityType ? String(relatedEntityType) : null,
      relatedEntityId: relatedEntityId ? String(relatedEntityId) : null,
      isSigned: isSigned === true,
    },
    select: { id: true, title: true, type: true, isSigned: true, createdAt: true },
  });

  return NextResponse.json(disclosure, { status: 201 });
}

/**
 * Mark a disclosure as signed by a user.
 * PUT /api/v2/disclosures/sign
 */
export async function PUT(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const disclosureId = searchParams.get("disclosureId");
  if (!disclosureId) return NextResponse.json({ error: "disclosureId required" }, { status: 400 });

  const disclosure = await prisma.disclosure.update({
    where: { id: String(disclosureId), tenantId: actor.tenantId },
    data: {
      isSigned: true,
      signedBy: actor.id,
      signedAt: new Date(),
    },
    select: { id: true, title: true, isSigned: true, signedBy: true, signedAt: true },
  });

  return NextResponse.json(disclosure);
}