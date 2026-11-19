import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";

/**
 * List consent signoffs for the tenant.
 * GET /api/v2/consent?userId=&scope=
 */
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const scope = searchParams.get("scope");

  const where: Record<string, unknown> = { tenantId: actor.tenantId, deletedAt: null };
  if (userId) where.signedBy = userId;
  if (scope) where.scope = scope;

  const signoffs = await prisma.consentSignoff.findMany({
    where,
    select: {
      id: true,
      signedBy: true,
      signedAt: true,
      scope: true,
      status: true,
      termsAndConditionsId: true,
    },
    orderBy: { signedAt: "desc" },
  });

  return NextResponse.json({ signoffs, count: signoffs.length });
}

/**
 * Sign off consent to a specific terms & conditions version.
 * POST /api/v2/consent
 */
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { termsAndConditionsId, scope, ipAddress, userAgent } = body;
  if (!termsAndConditionsId) {
    return NextResponse.json({ error: "MISSING_FIELDS: termsAndConditionsId required" }, { status: 400 });
  }

  const terms = await prisma.termsAndConditions.findFirst({
    where: { id: String(termsAndConditionsId), tenantId: actor.tenantId, deletedAt: null },
    select: { id: true, version: true, status: true, effectiveFrom: true, effectiveTo: true },
  });
  if (!terms) return NextResponse.json({ error: "TERMS_NOT_FOUND" }, { status: 404 });
  if (terms.status !== "ACTIVE") return NextResponse.json({ error: "TERMS_NOT_ACTIVE" }, { status: 409 });
  if (terms.effectiveTo && terms.effectiveTo < new Date()) {
    return NextResponse.json({ error: "TERMS_EXPIRED" }, { status: 409 });
  }

  // Upsert so a user can re-sign a new version without duplicates.
  const signoff = await prisma.consentSignoff.upsert({
    where: {
      tenantId_signedBy_termsAndConditionsId: {
        tenantId: actor.tenantId,
        signedBy: actor.id,
        termsAndConditionsId: terms.id,
      },
    },
    update: {
      status: "SIGNED",
      signedAt: new Date(),
      scope: scope ? String(scope) : "ALL",
    },
    create: {
      tenantId: actor.tenantId,
      hotelId: actor.hotelId ?? null,
      termsAndConditionsId: terms.id,
      signedBy: actor.id,
      signedAt: new Date(),
      scope: scope ? String(scope) : "ALL",
      status: "SIGNED",
      ipAddress: ipAddress ? String(ipAddress) : null,
      userAgent: userAgent ? String(userAgent) : null,
    },
    select: { id: true, signedBy: true, signedAt: true, scope: true, status: true },
  });

  return NextResponse.json(signoff, { status: 201 });
}

/**
 * Withdraw consent (revoke signoff) for a specific scope.
 * DELETE /api/v2/consent
 */
export async function DELETE(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { termsAndConditionsId } = body;
  if (!termsAndConditionsId) {
    return NextResponse.json({ error: "MISSING_FIELDS: termsAndConditionsId required" }, { status: 400 });
  }

  const signoff = await prisma.consentSignoff.findFirst({
    where: {
      tenantId: actor.tenantId,
      signedBy: actor.id,
      termsAndConditionsId: String(termsAndConditionsId),
      status: "SIGNED",
    },
  });
  if (!signoff) return NextResponse.json({ error: "CONSENT_NOT_FOUND" }, { status: 404 });

  await prisma.consentSignoff.update({
    where: { id: signoff.id },
    data: { status: "WITHDRAWN" },
  });

  return NextResponse.json({ id: signoff.id, status: "WITHDRAWN" });
}