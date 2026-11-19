import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

/**
 * List terms & conditions for the tenant (optionally filtered by hotel).
 * GET /api/v2/terms?hotelId=
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const hotelId = searchParams.get("hotelId");

  const terms = await prisma.termsAndConditions.findMany({
    where: {
      tenantId: actor.tenantId,
      deletedAt: null,
      status: "ACTIVE",
      ...(hotelId ? { hotelId } : { hotelId: null }),
    },
    select: {
      id: true,
      version: true,
      title: true,
      titleAr: true,
      content: true,
      contentAr: true,
      htmlContent: true,
      htmlContentAr: true,
      effectiveFrom: true,
      effectiveTo: true,
      status: true,
      createdAt: true,
    },
    orderBy: [{ effectiveFrom: "desc" }, { version: "desc" }],
  });

  return NextResponse.json({ terms, count: terms.length });
}

/**
 * Create / update a terms & conditions document (admin only).
 * POST /api/v2/terms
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

  const { hotelId, version, title, titleAr, content, contentAr, htmlContent, htmlContentAr, effectiveFrom, effectiveTo } = body;
  if (!version || !title || !effectiveFrom) {
    return NextResponse.json({ error: "MISSING_FIELDS: version, title, effectiveFrom required" }, { status: 400 });
  }

  const term = await prisma.termsAndConditions.create({
    data: {
      tenantId: actor.tenantId,
      hotelId: hotelId ? String(hotelId) : null,
      version: String(version),
      title: String(title),
      titleAr: titleAr ? String(titleAr) : null,
      content: String(content ?? ""),
      contentAr: contentAr ? String(contentAr) : null,
      htmlContent: htmlContent ? String(htmlContent) : null,
      htmlContentAr: htmlContentAr ? String(htmlContentAr) : null,
      effectiveFrom: new Date(String(effectiveFrom)),
      effectiveTo: effectiveTo ? new Date(String(effectiveTo)) : null,
    },
    select: { id: true, version: true, title: true, effectiveFrom: true, status: true },
  });

  return NextResponse.json(term, { status: 201 });
}