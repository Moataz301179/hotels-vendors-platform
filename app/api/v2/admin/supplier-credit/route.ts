import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { notify } from "@/lib/notifications/service";
import { STATUS_COPY } from "@/lib/funding/readiness-wizard";

/**
 * Platform review of a funder referral.
 *
 * GET lists the referrals whose member confirmed the application and attached
 * the approval screenshot, so an operator can open the evidence.
 * POST records the credit balance the operator read from that evidence. The
 * balance is staff-recorded — never an API response — and it is what the
 * supplier sees on their own account.
 */

async function requireAdmin() {
  const actor = await getActor();
  return actor && actor.platformRole === "ADMIN" ? actor : null;
}

const recordSchema = z.object({
  readinessId: z.string().trim().min(1).max(64),
  availableEgp: z.number().finite().min(0).max(1_000_000_000_000),
  creditLimitEgp: z.number().finite().min(0).max(1_000_000_000_000).optional(),
  settlementDays: z.number().int().min(1).max(365).optional(),
  /** The reference printed on the funder's own approval screen, when it has one. */
  facilityReference: z.string().trim().min(1).max(80).optional(),
  note: z.string().trim().min(10).max(1000),
});

export async function GET() {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const checks = await prisma.funderReadinessCheck.findMany({
    where: { status: { in: ["MEMBER_CONFIRMED_APP", "RESULT_RECORDED"] }, deletedAt: null },
    orderBy: { memberConfirmedAt: "desc" },
    take: 100,
    select: {
      id: true,
      tenantId: true,
      status: true,
      verdict: true,
      route: true,
      memberConfirmedAt: true,
      resultStatus: true,
      resultNote: true,
      verifiedOnboardingAt: true,
      tenant: { select: { name: true } },
    },
  });

  const rows = await Promise.all(
    checks.map(async (check) => {
      const supplier = await prisma.supplier.findFirst({
        where: { tenantId: check.tenantId, deletedAt: null },
        select: { id: true, name: true, taxId: true, city: true, governorate: true },
      });
      const document = await prisma.document.findFirst({
        where: { tenantId: check.tenantId, entityType: "FUNDER_READINESS", entityId: check.id, deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: { id: true, fileName: true, fileSize: true, createdAt: true, fileUrl: true },
      });
      const facility = supplier
        ? await prisma.olivCreditFacility.findFirst({
            where: { supplierId: supplier.id, deletedAt: null },
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              olivFacilityId: true,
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
      return {
        id: check.id,
        status: check.status,
        statusLabel: STATUS_COPY[check.status] ?? check.status,
        verdict: check.verdict,
        route: check.route,
        memberConfirmedAt: check.memberConfirmedAt?.toISOString() ?? null,
        verifiedOnboardingAt: check.verifiedOnboardingAt?.toISOString() ?? null,
        tenantName: check.tenant?.name ?? null,
        supplier,
        document,
        facility: facility
          ? {
              ...facility,
              availableEgp: facility.availableEgp?.toString() ?? null,
              creditLimitEgp: facility.creditLimitEgp?.toString() ?? null,
              utilizedEgp: facility.utilizedEgp?.toString() ?? null,
              approvedAt: facility.approvedAt?.toISOString() ?? null,
              updatedAt: facility.updatedAt.toISOString(),
            }
          : null,
      };
    }),
  );

  return NextResponse.json({ referrals: rows });
}

export async function POST(request: Request) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });

  const parsed = recordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_RECORD", detail: "A readiness record, the available balance and a note of at least 10 characters are required." },
      { status: 400 },
    );
  }
  const input = parsed.data;

  const check = await prisma.funderReadinessCheck.findFirst({
    where: { id: input.readinessId, deletedAt: null },
    select: { id: true, tenantId: true, userId: true, status: true, verifiedOnboardingAt: true, route: true },
  });
  if (!check) return NextResponse.json({ error: "CHECK_NOT_FOUND" }, { status: 404 });
  if (check.status !== "MEMBER_CONFIRMED_APP" && check.status !== "RESULT_RECORDED") {
    return NextResponse.json(
      { error: "SUBMISSION_REQUIRED", detail: "The member has not confirmed the application yet." },
      { status: 409 },
    );
  }

  const supplier = await prisma.supplier.findFirst({
    where: { tenantId: check.tenantId, deletedAt: null },
    select: { id: true, name: true },
  });
  if (!supplier) {
    return NextResponse.json({ error: "SUPPLIER_RECORD_REQUIRED" }, { status: 409 });
  }

  const existing = await prisma.olivCreditFacility.findFirst({
    where: { supplierId: supplier.id, deletedAt: null },
    select: { olivFacilityId: true },
  });
  // The funder's own facility reference when the operator has it; otherwise an
  // internal HotelsVendors reference so the row is identifiable without
  // inventing an identifier that belongs to the funder.
  const facilityReference = input.facilityReference ?? existing?.olivFacilityId ?? `hv-ref-${check.id}`;
  const now = new Date();
  const creditLimit = input.creditLimitEgp ?? null;
  const available = input.availableEgp;
  const utilized = creditLimit !== null && creditLimit >= available ? creditLimit - available : null;

  const facility = await prisma.olivCreditFacility.upsert({
    where: { olivFacilityId: facilityReference },
    create: {
      supplierId: supplier.id,
      tenantId: check.tenantId,
      olivFacilityId: facilityReference,
      settlementDays: input.settlementDays ?? 90,
      status: "ACTIVE",
      approvedAt: now,
      availableEgp: available,
      creditLimitEgp: creditLimit,
      utilizedEgp: utilized,
      lastSyncedAt: now,
    },
    update: {
      status: "ACTIVE",
      approvedAt: now,
      availableEgp: available,
      creditLimitEgp: creditLimit,
      utilizedEgp: utilized,
      lastSyncedAt: now,
      ...(input.settlementDays ? { settlementDays: input.settlementDays } : {}),
      deletedAt: null,
    },
    select: {
      id: true,
      olivFacilityId: true,
      availableEgp: true,
      creditLimitEgp: true,
      utilizedEgp: true,
      settlementDays: true,
      status: true,
      updatedAt: true,
    },
  });

  await prisma.funderReadinessCheck.update({
    where: { id: check.id },
    data: {
      status: "RESULT_RECORDED",
      resultStatus: "ACCEPTED",
      resultNote: input.note,
      resultRecordedAt: now,
      resultRecordedBy: actor.id,
      // A verified onboarding counts toward the credential gate.
      verifiedOnboardingAt: check.verifiedOnboardingAt ?? now,
    },
  });

  await appendAuditEntry({
    entityName: "FUNDER_READINESS",
    entityId: check.id,
    actionType: "STATUS_CHANGED",
    tenantId: check.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    // Staff-recorded, from the evidence the member uploaded.
    changes: {
      to: "RESULT_RECORDED",
      evidence: "STAFF_RECORDED",
      facilityReference,
      availableEgp: available,
      creditLimitEgp: creditLimit,
      note: input.note,
    },
  });

  await notify({
    tenantId: check.tenantId,
    userId: check.userId,
    type: "OLIV_STATUS",
    channel: "IN_APP",
    subject: "Your credit line balance is on your account",
    body: `Available balance EGP ${available.toLocaleString("en-EG")}${creditLimit !== null ? ` of a EGP ${creditLimit.toLocaleString("en-EG")} limit` : ""}. ${input.note}`,
    entityType: "FUNDER_READINESS",
    entityId: check.id,
  });

  return NextResponse.json({
    ok: true,
    check: { id: check.id, status: "RESULT_RECORDED", statusLabel: STATUS_COPY.RESULT_RECORDED },
    facility: {
      ...facility,
      availableEgp: facility.availableEgp?.toString() ?? null,
      creditLimitEgp: facility.creditLimitEgp?.toString() ?? null,
      utilizedEgp: facility.utilizedEgp?.toString() ?? null,
      updatedAt: facility.updatedAt.toISOString(),
    },
  });
}
