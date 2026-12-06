import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOnboardingActor } from "@/lib/v2-auth";
import { STATUS_COPY } from "@/lib/funding/readiness-wizard";

/**
 * What a supplier sees on their own account about the credit line they applied
 * for. Read-only. The balance is the figure an operator recorded from the
 * funder's approval screen; it is never an API response from the funder.
 */
export async function GET() {
  const actor = await getOnboardingActor();
  if (!actor || actor.platformRole !== "SUPPLIER") {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const supplier = await prisma.supplier.findFirst({
    where: { tenantId: actor.tenantId, deletedAt: null },
    select: { id: true },
  });

  const check = await prisma.funderReadinessCheck.findFirst({
    where: { tenantId: actor.tenantId, userId: actor.id, route: "SALES_FINANCING", deletedAt: null },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      verdict: true,
      memberConfirmedAt: true,
      resultStatus: true,
      resultNote: true,
      verifiedOnboardingAt: true,
    },
  });

  const facility = supplier
    ? await prisma.olivCreditFacility.findFirst({
        where: { supplierId: supplier.id, deletedAt: null },
        orderBy: { updatedAt: "desc" },
        select: {
          availableEgp: true,
          creditLimitEgp: true,
          utilizedEgp: true,
          settlementDays: true,
          status: true,
          approvedAt: true,
          updatedAt: true,
        },
      })
    : null;

  const evidence = check
    ? await prisma.document.findFirst({
        where: { tenantId: actor.tenantId, entityType: "FUNDER_READINESS", entityId: check.id, deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: { fileName: true, createdAt: true },
      })
    : null;

  return NextResponse.json({
    readiness: check
      ? {
          id: check.id,
          status: check.status,
          statusLabel: STATUS_COPY[check.status] ?? check.status,
          verdict: check.verdict,
          confirmedAt: check.memberConfirmedAt?.toISOString() ?? null,
          verifiedAt: check.verifiedOnboardingAt?.toISOString() ?? null,
          resultNote: check.resultNote,
        }
      : null,
    evidence: evidence ? { fileName: evidence.fileName, uploadedAt: evidence.createdAt.toISOString() } : null,
    facility: facility
      ? {
          availableEgp: facility.availableEgp?.toString() ?? null,
          creditLimitEgp: facility.creditLimitEgp?.toString() ?? null,
          utilizedEgp: facility.utilizedEgp?.toString() ?? null,
          settlementDays: facility.settlementDays,
          status: facility.status,
          approvedAt: facility.approvedAt?.toISOString() ?? null,
          recordedAt: facility.updatedAt.toISOString(),
        }
      : null,
    evidenceClass: "STAFF_RECORDED",
  });
}
