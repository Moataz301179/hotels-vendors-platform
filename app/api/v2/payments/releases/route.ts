import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PrismaReleaseStore } from "@/lib/payments/release/store-prisma";
import { olivReleaseFunder } from "@/lib/payments/release/funder-oliv";
import { loadReleaseInvoice } from "@/lib/payments/release/load-invoice";
import { createReleaseRateLimiter, releaseInvoice } from "@/lib/payments/release";
import { redisBacking } from "@/lib/payments/release/rate-limit-redis";
import { RELEASE_PATH_DISABLED_BODY, releasePathEnabled } from "@/lib/payments/release/flag";
import type { ReleaseApproval } from "@/lib/payments/release/authorisation";

const limiter = createReleaseRateLimiter({ backing: redisBacking() });

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const store = new PrismaReleaseStore(prisma);
  const releases = await prisma.paymentRelease.findMany({
    where: { tenantId: actor.tenantId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      invoiceId: true,
      amount: true,
      currency: true,
      status: true,
      anomaly: true,
      attemptCount: true,
      funderInstructionId: true,
      submittedAt: true,
      confirmedAt: true,
      lastError: true,
    },
  });
  void store;
  return NextResponse.json({ releases });
}

export async function POST(req: Request) {
  if (!releasePathEnabled()) {
    return NextResponse.json(RELEASE_PATH_DISABLED_BODY, { status: 501 });
  }
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const decision = await limiter.check({ tenantId: actor.tenantId, userId: actor.id });
  if (!decision.allowed) {
    return NextResponse.json(
      { error: decision.reason, retryAfterSeconds: decision.retryAfterSeconds },
      { status: 429, headers: { "Retry-After": String(decision.retryAfterSeconds) } }
    );
  }

  const body = (await req.json().catch(() => null)) as
    | { invoiceId?: string; approvalId?: string; funder?: string }
    | null;
  if (!body?.invoiceId) return NextResponse.json({ error: "INVOICE_ID_REQUIRED" }, { status: 400 });

  const loaded = await loadReleaseInvoice(prisma, { invoiceId: body.invoiceId, tenantId: actor.tenantId });
  if (!loaded.ok) return NextResponse.json({ error: loaded.code, message: loaded.message }, { status: 409 });

  let approval: ReleaseApproval | null = null;
  if (body.approvalId) {
    const row = await prisma.orderApproval.findFirst({
      where: { id: body.approvalId, orderId: loaded.invoice.orderId, deletedAt: null },
      select: { id: true, approverId: true, action: true, createdAt: true, approver: { select: { platformRole: true } } },
    });
    if (row) {
      approval = {
        userId: row.approverId,
        role: String(row.approver?.platformRole ?? ""),
        amount: loaded.invoice.amount,
        currency: loaded.invoice.currency,
        at: row.createdAt,
        invoiceId: loaded.invoice.id,
      };
    }
  }

  const outcome = await releaseInvoice(
    { store: new PrismaReleaseStore(prisma), funder: olivReleaseFunder },
    {
      actor: { userId: actor.id, role: String(actor.platformRole), tenantId: actor.tenantId },
      approval,
      funder: body.funder ?? "OLIV",
      invoice: loaded.invoice,
    }
  );

  if (outcome.ok) {
    return NextResponse.json(
      {
        releaseId: outcome.release.id,
        status: outcome.release.status,
        duplicate: outcome.duplicate,
        deliveryField: loaded.deliveryField,
      },
      { status: outcome.duplicate ? 200 : 201 }
    );
  }

  const httpStatus =
    outcome.code === "IDEMPOTENCY_KEY_REUSE" ? 409 : outcome.code === "OUTCOME_UNKNOWN" ? 202 : 403;
  return NextResponse.json(
    { error: outcome.code, message: outcome.message, releaseId: outcome.release?.id, status: outcome.release?.status },
    { status: httpStatus }
  );
}
