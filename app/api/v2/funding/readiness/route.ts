import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOnboardingActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import {
  CHECKLIST_VERSION,
  STATUS_COPY,
  VERDICT_COPY,
  evaluateReadiness,
  type Verdict,
} from "@/lib/funding/readiness-wizard";
import { buildHandoff, credentialState, type FunderRoute } from "@/lib/funding/funder-handoff";
import { notify } from "@/lib/notifications/service";

/**
 * Referral-only readiness wizard API.
 *
 * HotelsVendors records self-declared eligibility answers, a readiness verdict,
 * a consent and a manual referral lifecycle. It never approves, underwrites,
 * prices or lends, and it makes no call to the licensed funder in this phase —
 * there is no live credential. Every funder-owned outcome is member-reported or
 * staff-recorded and is labelled as such.
 *
 * Funder identity is resolved server-side and released only by POST .../handoff.
 */

const ALLOWED_ROLES = ["HOTEL", "SUPPLIER", "ADMIN"] as const;

/** Closed vocabulary for a staff-recorded licensed-funder result. */
const resultStatusSchema = z.enum([
  "ACCEPTED",
  "DECLINED",
  "MORE_INFORMATION_REQUIRED",
  "WITHDRAWN",
  "NO_DECISION",
]);

const answersSchema = z.object({
  egyptianBusiness: z.boolean(),
  etaEnrolled: z.boolean(),
  // The four-tap screen sends the two quantitative gates as the member's own
  // yes/no assertions. A caller that does have the exact date or figure may
  // still send it, and then the exact value decides the gate.
  etaFirstInvoiceAt: z.string().trim().min(4).max(40).nullish(),
  etaSalesT12M: z.number().finite().min(0).max(1_000_000_000_000).nullish(),
  etaTenureSixMonths: z.boolean().nullish(),
  etaSalesFiveMillion: z.boolean().nullish(),
});

const createSchema = z.object({
  route: z.enum(["PURCHASE_FINANCING", "SALES_FINANCING"]),
  answers: answersSchema,
});

const transitionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  action: z.enum([
    "CONSENT",
    "HANDOFF",
    "MEMBER_CONFIRMED_APP",
    "RECORD_RESULT",
    "VERIFY_ONBOARDING",
    "CLOSE",
  ]),
  /** Required for RECORD_RESULT — closed, auditable vocabulary. */
  resultStatus: resultStatusSchema.optional(),
  resultNote: z.string().trim().max(1000).optional(),
  /** Required for MEMBER_CONFIRMED_APP — the reference the member saw in-app. */
  memberReference: z.string().trim().max(160).optional(),
});

type Actor = NonNullable<Awaited<ReturnType<typeof getOnboardingActor>>>;

async function requireActor() {
  // A member fills this checklist while their workspace is still awaiting
  // verification, so the onboarding actor is allowed here. It grants nothing
  // operational: every member action below is scoped to rows this user owns,
  // and the staff actions require the ADMIN role.
  const actor = await getOnboardingActor();
  if (!actor) return null;
  if (!(ALLOWED_ROLES as readonly string[]).includes(actor.platformRole)) return null;
  return actor;
}

/** Own check, tenant-scoped. Never resolves across tenants. */
async function findOwnCheck(actor: Actor, id: string) {
  return prisma.funderReadinessCheck.findFirst({
    where: { id, tenantId: actor.tenantId, deletedAt: null },
    select: {
      id: true,
      status: true,
      route: true,
      verdict: true,
      consentRecordId: true,
      verifiedOnboardingAt: true,
      userId: true,
    },
  });
}

function serialise(check: {
  id: string;
  status: string;
  route: string;
  verdict: string;
  createdAt: Date;
  updatedAt: Date;
  handedOffAt: Date | null;
  memberConfirmedAt: Date | null;
  resultStatus: string | null;
  resultNote: string | null;
  verifiedOnboardingAt: Date | null;
}) {
  return {
    id: check.id,
    route: check.route,
    verdict: check.verdict,
    verdictCopy: VERDICT_COPY[check.verdict as Verdict] ?? VERDICT_COPY.NOT_YET,
    status: check.status,
    statusLabel: STATUS_COPY[check.status] ?? check.status,
    handedOffAt: check.handedOffAt?.toISOString() ?? null,
    memberConfirmedAt: check.memberConfirmedAt?.toISOString() ?? null,
    resultStatus: check.resultStatus,
    resultNote: check.resultNote,
    verifiedOnboardingAt: check.verifiedOnboardingAt?.toISOString() ?? null,
    // Funder-owned fields are never API-sourced in this phase.
    evidenceClass: "MEMBER_REPORTED",
    createdAt: check.createdAt.toISOString(),
    updatedAt: check.updatedAt.toISOString(),
  };
}

/** Verified onboardings for the credential gate. Tenant-scoped, own records. */
async function countVerifiedOnboardings(actor: Actor): Promise<number> {
  const rows = await prisma.funderReadinessCheck.count({
    where: {
      tenantId: actor.tenantId,
      deletedAt: null,
      verifiedOnboardingAt: { not: null },
    },
  });
  return rows;
}

/* ─────────────────────────────── GET ─────────────────────────────── */

export async function GET() {
  const actor = await requireActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const checks = await prisma.funderReadinessCheck.findMany({
    where: { tenantId: actor.tenantId, userId: actor.id, deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      status: true,
      route: true,
      verdict: true,
      createdAt: true,
      updatedAt: true,
      handedOffAt: true,
      memberConfirmedAt: true,
      resultStatus: true,
      resultNote: true,
      verifiedOnboardingAt: true,
    },
  });

  const verified = await countVerifiedOnboardings(actor);

  // Read-only confirmation of what is already on file. Nothing here is
  // collected by this wizard and nothing is sent to the funder from this route.
  const contact = await prisma.user.findFirst({
    where: { id: actor.id, tenantId: actor.tenantId, deletedAt: null },
    select: { email: true, name: true, companyName: true },
  });

  return NextResponse.json({
    checks: checks.map(serialise),
    credential: credentialState(verified),
    contact: {
      email: contact?.email ?? "",
      name: contact?.name ?? "",
      organisation: contact?.companyName ?? null,
    },
    // The funder is not named on any pre-handoff surface.
    funderNamed: false,
    checklistVersion: CHECKLIST_VERSION,
    decisionBoundary:
      "HotelsVendors runs a readiness checklist only. A licensed funder owns underwriting, limits, pricing, approval and funding.",
  });
}

/* ─────────────────────────────── POST ────────────────────────────── */

export async function POST(req: Request) {
  const actor = await requireActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_ANSWERS", detail: "A route and four eligibility answers are required." },
      { status: 400 },
    );
  }

  const { route, answers } = parsed.data;

  // A hotel applies to finance supplier invoices; a supplier applies against
  // invoices it issued. Route is derived from role, never trusted from input.
  const expectedRoute: FunderRoute =
    actor.platformRole === "SUPPLIER" ? "SALES_FINANCING" : "PURCHASE_FINANCING";
  if (route !== expectedRoute) {
    return NextResponse.json(
      { error: "ROUTE_NOT_PERMITTED", detail: `Your workspace offers ${expectedRoute}.` },
      { status: 403 },
    );
  }

  const result = evaluateReadiness({
    egyptianBusiness: answers.egyptianBusiness,
    etaEnrolled: answers.etaEnrolled,
    etaFirstInvoiceAt: answers.etaFirstInvoiceAt ?? null,
    etaSalesT12M: answers.etaSalesT12M ?? null,
    etaTenureSixMonths: answers.etaTenureSixMonths ?? null,
    etaSalesFiveMillion: answers.etaSalesFiveMillion ?? null,
  });

  const existing = await prisma.funderReadinessCheck.findFirst({
    where: { tenantId: actor.tenantId, userId: actor.id, route, deletedAt: null },
    select: { id: true, status: true },
  });

  const data = {
    route,
    egyptianBusiness: answers.egyptianBusiness,
    etaEnrolled: answers.etaEnrolled,
    etaFirstInvoiceAt: answers.etaFirstInvoiceAt ? new Date(answers.etaFirstInvoiceAt) : null,
    etaSalesT12M: answers.etaSalesT12M ?? null,
    etaTenureSixMonths: answers.etaTenureSixMonths ?? null,
    etaSalesFiveMillion: answers.etaSalesFiveMillion ?? null,
    verdict: result.verdict,
    verdictReasons: JSON.stringify(result.reasons.map((reason) => reason.id)),
    checklistVersion: CHECKLIST_VERSION,
    platformRole: actor.platformRole as never,
  };

  const saved = existing
    ? await prisma.funderReadinessCheck.update({
        where: { id: existing.id },
        data,
        select: {
          id: true, status: true, route: true, verdict: true,
          createdAt: true, updatedAt: true, handedOffAt: true, memberConfirmedAt: true,
          resultStatus: true, resultNote: true, verifiedOnboardingAt: true,
        },
      })
    : await prisma.funderReadinessCheck.create({
        data: {
          ...data,
          tenantId: actor.tenantId,
          userId: actor.id,
          status: "CHECKLIST_STARTED",
        },
        select: {
          id: true, status: true, route: true, verdict: true,
          createdAt: true, updatedAt: true, handedOffAt: true, memberConfirmedAt: true,
          resultStatus: true, resultNote: true, verifiedOnboardingAt: true,
        },
      });

  await appendAuditEntry({
    entityName: "FUNDER_READINESS",
    entityId: saved.id,
    actionType: "SUBMITTED",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    // Answers and verdict only. No credential, no funder identity.
    changes: { route, verdict: result.verdict, unmet: result.reasons.map((r) => r.id) },
  });

  return NextResponse.json(
    {
      check: serialise(saved),
      gates: result.gates.map((gate) => ({
        id: gate.id,
        met: gate.met,
        indeterminate: gate.indeterminate,
        reason: gate.reason,
      })),
      verdictCopy: VERDICT_COPY[result.verdict],
    },
    { status: 201 },
  );
}

/* ────────────────────────────── PATCH ────────────────────────────── */

export async function PATCH(req: Request) {
  const actor = await requireActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const parsed = transitionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_TRANSITION" }, { status: 400 });
  }

  const { id, action } = parsed.data;
  const check = await findOwnCheck(actor, id);
  if (!check) return NextResponse.json({ error: "CHECK_NOT_FOUND" }, { status: 404 });

  // Staff-only actions. Sidebar visibility is not authorization.
  const staffActions = ["RECORD_RESULT", "VERIFY_ONBOARDING"];
  if (staffActions.includes(action) && actor.platformRole !== "ADMIN") {
    return NextResponse.json({ error: "ADMIN_REQUIRED" }, { status: 403 });
  }
  // Member actions are for the member who started the check.
  if (!staffActions.includes(action) && check.userId !== actor.id) {
    return NextResponse.json({ error: "CHECK_NOT_YOURS" }, { status: 403 });
  }

  const now = new Date();

  if (action === "CONSENT") {
    // Versioned, timestamped, tenant-scoped consent. Partner id is a stable
    // internal key, not a display name — it is never returned to the client.
    const consent = await prisma.consentRecord.upsert({
      where: {
        userId_consentType_partnerId: {
          userId: actor.id,
          consentType: "FUNDER_REFERRAL_DATA_SHARING",
          partnerId: "licensed_funder_referral",
        },
        deletedAt: null,
      } as never,
      update: { status: "GRANTED", withdrawnAt: null, withdrawalReason: null, consentVersion: CHECKLIST_VERSION },
      create: {
        userId: actor.id,
        tenantId: actor.tenantId,
        consentType: "FUNDER_REFERRAL_DATA_SHARING",
        partnerId: "licensed_funder_referral",
        consentVersion: CHECKLIST_VERSION,
        dataCategories: "business_registration_status,eta_enrolment_status,first_invoice_date,platform_sales_t12m",
        status: "GRANTED",
        processingPurposes: "REFERRAL_TO_LICENSED_FUNDER",
        retentionPeriodDays: 365,
      },
      select: { id: true },
    });

    await prisma.funderReadinessCheck.update({
      where: { id: check.id },
      data: { status: "CONSENTED", consentRecordId: consent.id },
    });
    await appendAuditEntry({
      entityName: "FUNDER_READINESS",
      entityId: check.id,
      actionType: "CONSENT_SIGNED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { consentVersion: CHECKLIST_VERSION },
    });
    return NextResponse.json({ ok: true, status: "CONSENTED", statusLabel: STATUS_COPY.CONSENTED });
  }

  if (action === "HANDOFF") {
    if (!check.consentRecordId) {
      return NextResponse.json(
        { error: "CONSENT_REQUIRED", detail: "Consent is required before any handoff." },
        { status: 409 },
      );
    }
    // Funder identity is released only at this authorized stage. The published
    // readiness verdict must be affirmatively met on the server, not just in the
    // wizard UI, before any introduction can be produced.
    if (check.verdict !== "READY_TO_APPLY") {
      return NextResponse.json(
        { error: "READY_TO_APPLY_REQUIRED", detail: "The published readiness gates must be met before a funder introduction." },
        { status: 409 },
      );
    }
    if (check.status === "CHECKLIST_STARTED" || check.status === "CONSENTED") {
      await prisma.funderReadinessCheck.update({
        where: { id: check.id },
        data: { status: "HANDED_OFF", handedOffAt: now },
      });
      await appendAuditEntry({
        entityName: "FUNDER_READINESS",
        entityId: check.id,
        actionType: "ROUTE_PARTNER",
        tenantId: actor.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: { route: check.route, handoff: "MANUAL_APP_HANDOFF" },
      });
    }

    const verified = await countVerifiedOnboardings(actor);
    // Funder name and public entry point are released here and only here.
    const handoff = buildHandoff({
      route: check.route as FunderRoute,
      tenantId: actor.tenantId,
      readinessId: check.id,
      verifiedOnboardings: verified,
    });

    return NextResponse.json({
      handoff,
      status: "HANDED_OFF",
      statusLabel: STATUS_COPY.HANDED_OFF,
      notice:
        "You will now leave HotelsVendors to continue with a licensed funder. Your application, documents, contract and any funding decision are handled by that licensed funder.",
    });
  }

  if (action === "MEMBER_CONFIRMED_APP") {
    if (check.status !== "HANDED_OFF") {
      return NextResponse.json({ error: "HANDOFF_REQUIRED_FIRST" }, { status: 409 });
    }
    // The member's confirmation is only accepted with the evidence it claims:
    // a stored screenshot attached to this check, in this tenant.
    const evidence = await prisma.document.findFirst({
      where: {
        tenantId: actor.tenantId,
        entityType: "FUNDER_READINESS",
        entityId: check.id,
        deletedAt: null,
      },
      select: { id: true, fileName: true, fileSize: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    if (!evidence) {
      return NextResponse.json(
        { error: "EVIDENCE_REQUIRED", detail: "Attach the approval screenshot before confirming." },
        { status: 409 },
      );
    }
    await prisma.funderReadinessCheck.update({
      where: { id: check.id },
      data: {
        status: "MEMBER_CONFIRMED_APP",
        memberConfirmedAt: now,
        memberReference: parsed.data.memberReference || null,
      },
    });
    await appendAuditEntry({
      entityName: "FUNDER_READINESS",
      entityId: check.id,
      actionType: "STATUS_CHANGED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { to: "MEMBER_CONFIRMED_APP", evidence: "MEMBER_REPORTED" },
    });
    // Platform review is notified through the durable notification record, so
    // a submission cannot sit unseen. One row per active administrator.
    const tenant = await prisma.tenant.findFirst({
      where: { id: actor.tenantId, deletedAt: null },
      select: { name: true },
    });
    const administrators = await prisma.user.findMany({
      where: { platformRole: "ADMIN", status: "ACTIVE", deletedAt: null },
      select: { id: true, tenantId: true },
      take: 25,
    });
    for (const administrator of administrators) {
      await notify({
        tenantId: administrator.tenantId,
        userId: administrator.id,
        type: "OLIV_STATUS",
        channel: "IN_APP",
        subject: "Credit-line screenshot waiting for a balance",
        body: `${tenant?.name ?? "A vendor"} confirmed their application and attached the approval screenshot (${evidence.fileName}). Record the balance from it in the vendor verification queue.`,
        entityType: "FUNDER_READINESS",
        entityId: check.id,
      });
    }
    return NextResponse.json({
      ok: true,
      status: "MEMBER_CONFIRMED_APP",
      statusLabel: STATUS_COPY.MEMBER_CONFIRMED_APP,
      evidenceDocumentId: evidence.id,
    });
  }

  if (action === "RECORD_RESULT") {
    const resultStatus = parsed.data.resultStatus;
    if (!resultStatus) {
      return NextResponse.json({ error: "RESULT_STATUS_REQUIRED" }, { status: 400 });
    }
    await prisma.funderReadinessCheck.update({
      where: { id: check.id },
      data: {
        status: "RESULT_RECORDED",
        resultStatus,
        resultNote: parsed.data.resultNote ?? null,
        resultRecordedAt: now,
        resultRecordedBy: actor.id,
      },
    });
    await appendAuditEntry({
      entityName: "FUNDER_READINESS",
      entityId: check.id,
      actionType: "STATUS_CHANGED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      // Staff-recorded, not an API response.
      changes: { to: "RESULT_RECORDED", resultStatus, evidence: "STAFF_RECORDED" },
    });
    return NextResponse.json({ ok: true, status: "RESULT_RECORDED", statusLabel: STATUS_COPY.RESULT_RECORDED });
  }

  if (action === "VERIFY_ONBOARDING") {
    await prisma.funderReadinessCheck.update({
      where: { id: check.id },
      data: { verifiedOnboardingAt: now },
    });
    await appendAuditEntry({
      entityName: "FUNDER_READINESS",
      entityId: check.id,
      actionType: "COMPLETED",
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { verifiedOnboarding: true },
    });
    const verified = await countVerifiedOnboardings(actor);
    return NextResponse.json({ ok: true, verifiedOnboardings: verified, credential: credentialState(verified) });
  }

  // CLOSE
  await prisma.funderReadinessCheck.update({
    where: { id: check.id },
    data: { status: "CLOSED", deletedAt: now },
  });
  await appendAuditEntry({
    entityName: "FUNDER_READINESS",
    entityId: check.id,
    actionType: "ARCHIVE",
    tenantId: actor.tenantId,
    actorId: actor.id,
    actorRole: actor.platformRole,
    changes: { to: "CLOSED" },
  });
  return NextResponse.json({ ok: true, status: "CLOSED", statusLabel: STATUS_COPY.CLOSED });
}
