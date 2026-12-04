import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { syncApprovedFacilityToHotel } from "@/lib/finance/credit-facility-sync";

const MIN_REQUEST = 50_000;
const MAX_REQUEST = 20_000_000;

/**
 * Hotel funding onboarding.
 * HOTEL: apply for a credit facility (PENDING until a funder/administrator
 *        approves it). ADMIN: list the request queue and approve with a limit.
 * The platform never lends: an approved facility is extended by the partner,
 * and every state change is hash-chain audited.
 */
export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "HOTEL") return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  if (!actor.hotelId) return NextResponse.json({ error: "HOTEL_PROFILE_REQUIRED", detail: "Your account is not tied to a property yet." }, { status: 409 });

  const body = (await req.json().catch(() => null)) as { requestedLimit?: unknown; purpose?: unknown; factoringCompanyId?: unknown } | null;
  const requested = Number(body?.requestedLimit);
  if (!Number.isFinite(requested) || requested < MIN_REQUEST || requested > MAX_REQUEST) {
    return NextResponse.json({ error: "INVALID_REQUESTED_LIMIT", detail: `Request between ${MIN_REQUEST} and ${MAX_REQUEST} EGP.` }, { status: 400 });
  }
  const purpose = typeof body?.purpose === "string" ? body.purpose.slice(0, 400) : null;

  const existingPending = await prisma.creditFacility.findFirst({
    where: { tenantId: actor.tenantId, hotelId: actor.hotelId, status: "PENDING", deletedAt: null },
    select: { id: true },
  });
  if (existingPending) return NextResponse.json({ error: "APPLICATION_ALREADY_PENDING", facilityId: existingPending.id }, { status: 409 });

  const factoringCompanyId = typeof body?.factoringCompanyId === "string" ? body.factoringCompanyId : null;
  const facility = await prisma.creditFacility.create({
    data: {
      tenantId: actor.tenantId,
      hotelId: actor.hotelId,
      ...(factoringCompanyId ? { factoringCompanyId } : {}), // assigned during review
      status: "PENDING",
      limit: requested, // the requested amount until approval sets the granted limit
    },
  });
  await appendAuditEntry({
    entityName: "CREDIT_FACILITY",
    entityId: facility.id,
    actionType: "CREATED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { requestedLimit: requested, purpose, basis: "HOTEL_FUNDING_APPLICATION" },
  });
  return NextResponse.json({
    facility: { id: facility.id, status: facility.status, requestedLimit: requested },
    note: "Application recorded. An external funder or the platform administrator reviews it; HotelsVendors does not lend.",
  });
}

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  if (actor.platformRole === "HOTEL") {
    const facilities = await prisma.creditFacility.findMany({
      where: { tenantId: actor.tenantId, ...(actor.hotelId ? { hotelId: actor.hotelId } : {}), deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, limit: true, utilized: true, interestRate: true, approvedAt: true, createdAt: true, factoringCompany: { select: { name: true } } },
    });
    return NextResponse.json({ facilities });
  }
  if (actor.platformRole === "ADMIN") {
    const queue = await prisma.creditFacility.findMany({
      where: { tenantId: actor.tenantId, status: "PENDING", deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, hotelId: true, limit: true, createdAt: true, hotel: { select: { name: true, city: true } } },
    });
    return NextResponse.json({ queue });
  }
  return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
}

export async function PATCH(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "ADMIN") return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { facilityId?: unknown; decision?: unknown; grantedLimit?: unknown; factoringCompanyId?: unknown } | null;
  const facilityId = typeof body?.facilityId === "string" ? body.facilityId : "";
  const decision = body?.decision === "APPROVE" || body?.decision === "REJECT" ? body.decision : null;
  if (!facilityId || !decision) return NextResponse.json({ error: "FACILITY_AND_DECISION_REQUIRED" }, { status: 400 });

  const facility = await prisma.creditFacility.findFirst({ where: { id: facilityId, tenantId: actor.tenantId, status: "PENDING", deletedAt: null } });
  if (!facility) return NextResponse.json({ error: "PENDING_FACILITY_NOT_FOUND" }, { status: 404 });

  const grantedLimit = Number(body?.grantedLimit ?? facility.limit ?? 0);
  if (decision === "APPROVE" && (!Number.isFinite(grantedLimit) || grantedLimit < MIN_REQUEST || grantedLimit > MAX_REQUEST)) {
    return NextResponse.json(
      { error: "GRANTED_LIMIT_OUT_OF_RANGE", detail: `Grant between ${MIN_REQUEST} and ${MAX_REQUEST} EGP.` },
      { status: 400 },
    );
  }

  let outcome: {
    updated: { id: string; status: string; limit: unknown };
    creditSync: Awaited<ReturnType<typeof syncApprovedFacilityToHotel>> | null;
  };
  try {
    outcome = await prisma.$transaction(async (tx) => {
      const updated = await tx.creditFacility.update({
        where: { id: facility.id },
        data: decision === "APPROVE"
          ? {
              status: "ACTIVE",
              approvedAt: new Date(),
              limit: grantedLimit,
              utilized: 0,
              ...(typeof body?.factoringCompanyId === "string" ? { factoringCompanyId: body.factoringCompanyId } : {}),
            }
          : { status: "REJECTED" },
      });
      let creditSync: Awaited<ReturnType<typeof syncApprovedFacilityToHotel>> | null = null;
      if (decision === "APPROVE") {
        // The approval is not usable until the hotel figures are synced. Doing
        // both in one transaction prevents an approved but invisible line.
        creditSync = await syncApprovedFacilityToHotel({ tenantId: actor.tenantId, facilityId: updated.id, db: tx });
        if (!creditSync.ok) throw new Error(`CREDIT_SYNC_${creditSync.code}`);
      }
      await appendAuditEntry({
        entityName: "CREDIT_FACILITY",
        entityId: facility.id,
        actionType: "STATUS_CHANGED",
        tenantId: actor.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: {
          decision,
          grantedLimit: decision === "APPROVE" ? grantedLimit : null,
          previousLimit: Number(facility.limit ?? 0),
          creditSync: creditSync?.ok
            ? { limit: creditSync.limit, used: creditSync.used, available: creditSync.available, changed: creditSync.changed }
            : null,
        },
      }, tx);
      return { updated, creditSync };
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("CREDIT_SYNC_")) {
      return NextResponse.json({ error: "CREDIT_LINE_NOT_SYNCED", detail: error.message }, { status: 409 });
    }
    throw error;
  }
  const creditLine = outcome.creditSync?.ok
    ? { limit: outcome.creditSync.limit, used: outcome.creditSync.used, available: outcome.creditSync.available, changed: outcome.creditSync.changed }
    : null;
  return NextResponse.json({
    facility: { id: outcome.updated.id, status: outcome.updated.status, limit: Number(outcome.updated.limit ?? 0) },
    creditLine,
  });
}
