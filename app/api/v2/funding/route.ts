import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { evaluateFactoringGate } from "@/lib/fintech/factoring-gate";
import { createSchedule, postPaymentAllocation, postScheduleSettlementJournal } from "@/lib/accounting/schedule";
import { releaseCreditPrincipal } from "@/lib/accounting/credit-line";

const visibleRoles = ["HOTEL", "SUPPLIER", "FACTORING", "ADMIN"];
const transitions: Record<string, string[]> = {
  PENDING: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["DISBURSED"],
  DISBURSED: ["SETTLED", "DEFAULTED"],
  REJECTED: [],
  SETTLED: [],
  DEFAULTED: [],
};

function parseProviderEvidence(value: string | null) {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!visibleRoles.includes(actor.platformRole)) return NextResponse.json({ error: "FUNDING_ROLE_REQUIRED" }, { status: 403 });
  if (actor.platformRole === "FACTORING" && !actor.factoringCompanyId) return NextResponse.json({ error: "FUNDER_PROFILE_REQUIRED" }, { status: 403 });

  const requestWhere = actor.platformRole === "FACTORING"
    ? { factoringCompanyId: actor.factoringCompanyId!, deletedAt: null }
    : actor.platformRole === "SUPPLIER"
      ? { invoice: { supplierId: actor.supplierId ?? "", supplier: { tenantId: actor.tenantId } }, deletedAt: null }
      : { tenantId: actor.tenantId, deletedAt: null };
  const companyWhere = actor.platformRole === "FACTORING"
    ? { id: actor.factoringCompanyId!, status: "ACTIVE" as const }
    : { status: "ACTIVE" as const };
  const [requests, companies] = await Promise.all([
    prisma.factoringRequest.findMany({
      where: requestWhere,
      select: { id: true, invoiceId: true, status: true, requestedAmount: true, requestedAt: true, factoringCompanyId: true, disbursedAt: true, settledAt: true, partnerResponse: true },
      orderBy: { requestedAt: "desc" },
      take: 50,
    }),
    prisma.factoringCompany.findMany({ where: companyWhere, select: { id: true, name: true }, take: 50 }),
  ]);
  return NextResponse.json({
    requests,
    companies,
    decisionBoundary: "External funders approve, disburse, and settle financing. HOTELSVENDORS records referrals and provider-reported status only.",
  });
}

export async function POST(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "SUPPLIER" || !actor.supplierId) return NextResponse.json({ error: "SUPPLIER_FUNDING_REFERRAL_REQUIRED" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const idempotencyKey = req.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || idempotencyKey.length > 160) {
    return NextResponse.json({ error: "A valid Idempotency-Key header is required." }, { status: 400 });
  }
  if (typeof body?.invoiceId !== "string" || typeof body?.factoringCompanyId !== "string") {
    return NextResponse.json({ error: "Invoice and funder are required." }, { status: 400 });
  }

  const [invoice, company] = await Promise.all([
    prisma.invoice.findFirst({
      where: {
        id: body.invoiceId,
        supplierId: actor.supplierId,
        supplier: { id: actor.supplierId, tenantId: actor.tenantId },
        status: "VALIDATED",
        etaStatus: "ACCEPTED",
        etaUuid: { not: null },
        digitalSignature: { not: null },
        taxInvoiceVerified: true, // only verified tax invoices may be funded
        deletedAt: null,
        order: { status: "DELIVERED", paymentGuaranteed: true, goodsReceiptNotes: { some: { status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] }, deletedAt: null } } },
      },
      select: { id: true, tenantId: true, total: true, etaUuid: true, etaStatus: true, hotelId: true, orderId: true, factoringRequests: { select: { id: true } } },
    }),
    prisma.factoringCompany.findFirst({ where: { id: body.factoringCompanyId, status: "ACTIVE" }, select: { id: true } }),
  ]);
  if (!invoice) return NextResponse.json({ error: "VERIFIED_INVOICE_REQUIRED" }, { status: 404 });
  if (!company) return NextResponse.json({ error: "ACTIVE_FUNDER_REQUIRED" }, { status: 404 });

  const existing = await prisma.factoringRequest.findFirst({
    where: { tenantId: invoice.tenantId, referralIdempotencyKey: idempotencyKey, deletedAt: null },
  });
  if (existing) {
    if (existing.invoiceId !== body.invoiceId || existing.factoringCompanyId !== body.factoringCompanyId) {
      return NextResponse.json({ error: "IDEMPOTENCY_KEY_CONFLICT" }, { status: 409 });
    }
    return NextResponse.json({ referral: existing, moneyMoved: false, idempotentReplay: true });
  }
  // Invoice.factoringRequests is a one-to-one relation (FactoringRequest?), not
  // a list. A first referral is a null relation, not an empty array.
  if (invoice.factoringRequests) {
    return NextResponse.json({ error: "FUNDING_REFERRAL_ALREADY_EXISTS" }, { status: 409 });
  }

  // Facility + the order line's dual prices, resolved after the invoice is known.
  const [facility, orderLine] = await Promise.all([
    prisma.creditFacility.findFirst({
      where: { hotelId: invoice.hotelId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    }),
    prisma.orderItem.findFirst({
      where: { orderId: invoice.orderId, deletedAt: null },
      select: { creditPrice: true, cashPrice: true, unitPrice: true, supplierConfirmedConversion: true },
    }),
  ]);

  // ── DUAL-PRICE GATE ──
  // Automation negotiates on the CASH price only. Credit-only prices are
  // converted at the 12% buffer and require supplier confirmation. A buffer
  // below 8% blocks factoring. The ETA UUID + facility gates run here too.
  const gate = await evaluateFactoringGate({
    tenantId: invoice.tenantId,
    entityId: invoice.id,
    actorId: actor.id,
    actorRole: actor.platformRole,
    etaUuid: invoice.etaUuid,
    etaAccepted: invoice.etaStatus === "ACCEPTED",
    facilityStatus: (facility?.status ?? "PENDING") as "PENDING" | "ACTIVE" | "REJECTED" | "EXPIRED",
    alreadyFactorized: false,
    supplierCreditPrice: orderLine?.creditPrice != null ? Number(orderLine.creditPrice) : null,
    supplierCashPrice: orderLine?.cashPrice != null ? Number(orderLine.cashPrice) : orderLine?.unitPrice != null ? Number(orderLine.unitPrice) : null,
    supplierConfirmedConversion: orderLine?.supplierConfirmedConversion ?? false,
    invoiceAmount: Number(invoice.total ?? 0),
  });
  if (!gate.released) {
    return NextResponse.json({
      error: "FACTORING_GATE_BLOCKED",
      detail: gate.decision.reason,
      blockingGate: gate.decision.blockingGate,
      bufferRateBps: gate.price.resolvedBufferBps,
      creditPrice: gate.price.creditPrice,
      cashPrice: gate.price.cashPrice,
      convertedCashPrice: gate.price.convertedCashPrice,
      disclaimer: gate.disclaimer,
    }, { status: 409 });
  }
  // ── /GATE ──

  const invoiceTotal = Number(invoice.total ?? 0);
  const scheduleType = body.scheduleType === undefined ? "SCHEDULE_90" : body.scheduleType;
  if (scheduleType !== "SCHEDULE_90" && scheduleType !== "SCHEDULE_180") {
    return NextResponse.json({ error: "SCHEDULE_TYPE_INVALID" }, { status: 400 });
  }
  const requestedAmount = body.requestedAmount === undefined ? invoiceTotal : Number(body.requestedAmount);
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0 || requestedAmount > invoiceTotal) {
    return NextResponse.json({ error: "Requested amount must be positive and cannot exceed the verified invoice total." }, { status: 400 });
  }

  const referral = await prisma.$transaction(async (tx) => {
    const created = await tx.factoringRequest.create({
      data: {
        invoiceId: invoice.id,
        factoringCompanyId: company.id,
        tenantId: invoice.tenantId,
        requestedAmount,
        referralIdempotencyKey: idempotencyKey,
        status: "PENDING",
        resolvedCashEquivalent: gate.decision.automationPrice,
        resolvedBufferBps: gate.price.resolvedBufferBps,
        convertedToCash: gate.price.scenario === "CREDIT_ONLY",
        bufferAmount: gate.price.bufferAmount,
        partnerResponse: JSON.stringify({ lifecycle: "REFERRAL_RECORDED", recordedAt: new Date().toISOString(), scheduleType }),
      },
    });
    await tx.invoice.update({ where: { id: invoice.id }, data: { factoringStatus: "OFFERED", factoringCompanyId: company.id } });
    await appendAuditEntry({
      entityName: "FACTORING_REQUEST",
      entityId: created.id,
      actionType: "CREATED",
      tenantId: invoice.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        invoiceId: invoice.id, factoringCompanyId: company.id, status: "PENDING", requestedAmount,
        automationPriceBasis: gate.decision.priceBasis,
        automationPrice: gate.decision.automationPrice,
        scenario: gate.price.scenario,
        disclaimer: gate.disclaimer,
      },
    }, tx);
    return created;
  });
  return NextResponse.json({ referral, moneyMoved: false }, { status: 201 });
}

export async function PATCH(req: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== "FACTORING" || !actor.factoringCompanyId) return NextResponse.json({ error: "AUTHORIZED_FUNDER_REQUIRED" }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string" || typeof body?.status !== "string") {
    return NextResponse.json({ error: "Funding referral and provider status are required." }, { status: 400 });
  }
  const request = await prisma.factoringRequest.findFirst({ where: { id: body.id, factoringCompanyId: actor.factoringCompanyId, deletedAt: null } });
  if (!request) return NextResponse.json({ error: "FUNDING_REFERRAL_NOT_FOUND" }, { status: 404 });
  const recordedEvidence = parseProviderEvidence(request.partnerResponse) as Record<string, unknown>;
  if (request.status === body.status && recordedEvidence.externalReference === body.externalReference) {
    return NextResponse.json({ updated: true, status: body.status, moneyMoved: false, idempotentReplay: true });
  }
  if (!transitions[request.status]?.includes(body.status)) return NextResponse.json({ error: "INVALID_FUNDING_TRANSITION" }, { status: 409 });
  if (["DISBURSED", "SETTLED", "DEFAULTED"].includes(body.status)
    && (typeof body.externalReference !== "string" || !body.externalReference.trim())) {
    return NextResponse.json({ error: "EXTERNAL_PROVIDER_REFERENCE_REQUIRED" }, { status: 400 });
  }

  // Funder sets their own rates (not HV deciding) — allowed on UNDER_REVIEW or APPROVED
  const funderDiscountRate = typeof body.discountRate === "number" && body.discountRate >= 0 && body.discountRate <= 1 ? body.discountRate : null;
  const funderAdvanceRate = typeof body.advanceRate === "number" && body.advanceRate >= 0 && body.advanceRate <= 1 ? body.advanceRate : null;
  const funderMembershipDiscount = typeof body.membershipDiscount === "number" && body.membershipDiscount >= 0 && body.membershipDiscount <= 1 ? body.membershipDiscount : null;

  const now = new Date();
  const providerEvidence = {
    ...recordedEvidence,
    providerStatus: body.status,
    externalReference: typeof body.externalReference === "string" ? body.externalReference.trim() : undefined,
    reconciliationNote: typeof body.reconciliationNote === "string" ? body.reconciliationNote.slice(0, 1000) : undefined,
    recordedAt: now.toISOString(),
    recordedByFunder: actor.factoringCompanyId,
  };
  const changed = await prisma.$transaction(async (tx) => {
    const updated = await tx.factoringRequest.updateMany({
      where: { id: request.id, factoringCompanyId: actor.factoringCompanyId!, status: request.status, deletedAt: null },
      data: {
        status: body.status,
        partnerResponse: JSON.stringify(providerEvidence),
        ...(body.status === "DISBURSED" ? { disbursedAt: now } : {}),
        ...(body.status === "SETTLED" ? { settledAt: now } : {}),
        ...(funderDiscountRate !== null ? { discountRate: funderDiscountRate } : {}),
        ...(funderAdvanceRate !== null ? { advanceRate: funderAdvanceRate } : {}),
        ...(funderMembershipDiscount !== null ? { membershipDiscount: funderMembershipDiscount } : {}),
      },
    });
    if (updated.count !== 1) return false;
    // The approved repayment schedule is computed and stored at the financial
    // event, not at settlement. This runs in the same transaction as the
    // provider status change and is idempotent per referral.
    if (body.status === "APPROVED" && request.invoiceId) {
      const evidence = parseProviderEvidence(request.partnerResponse) as { scheduleType?: unknown };
      const storedScheduleType = evidence.scheduleType === "SCHEDULE_180" ? "SCHEDULE_180" : "SCHEDULE_90";
      const invoice = await tx.invoice.findFirst({
        where: { id: request.invoiceId, tenantId: request.tenantId, deletedAt: null },
        select: { id: true, hotelId: true, total: true },
      });
      if (!invoice?.hotelId || invoice.total == null) throw new Error("SCHEDULE_INVOICE_NOT_FOUND");
      await createSchedule(tx, {
        tenantId: request.tenantId,
        hotelId: invoice.hotelId,
        invoiceId: invoice.id,
        fundingRequestId: request.id,
        scheduleType: storedScheduleType,
        amount: Number(invoice.total),
        interestRate: storedScheduleType === "SCHEDULE_180" ? 0.025 : 0,
      });
    }
    await appendAuditEntry({
      entityName: "FACTORING_REQUEST",
      entityId: request.id,
      actionType: "STATUS_CHANGED",
      tenantId: request.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { from: request.status, to: body.status, externalReference: providerEvidence.externalReference ?? null, funderDiscountRate, funderAdvanceRate, funderMembershipDiscount },
    }, tx);
    if (body.status === "SETTLED" && request.invoiceId) {
      const [schedule, invoice] = await Promise.all([
        tx.schedule.findFirst({ where: { fundingId: request.id, tenantId: request.tenantId, deletedAt: null }, select: { id: true, hotelId: true, amount: true, paidAmount: true } }),
        tx.invoice.findFirst({ where: { id: request.invoiceId, tenantId: request.tenantId, deletedAt: null }, select: { orderId: true, total: true } }),
      ]);
      if (schedule?.hotelId && invoice) {
        const alreadyAllocated = await tx.paymentAllocation.groupBy({
          by: ["allocationType"],
          where: { paymentId: request.id, scheduleId: schedule.id },
          _sum: { amount: true },
        });
        const allocated = Object.fromEntries(alreadyAllocated.map((row) => [row.allocationType, Number(row._sum.amount ?? 0)]));
        const invoicePrincipal = Number(invoice.total ?? 0);
        const scheduleTotal = Number(schedule.amount ?? 0);
        const interestTotal = Math.max(0, scheduleTotal - invoicePrincipal);
        const interestDue = Math.max(0, interestTotal - (allocated.INTEREST ?? 0));
        const principalDue = Math.max(0, invoicePrincipal - (allocated.PRINCIPAL ?? 0));
        const settlementAmount = interestDue + principalDue;

        if (settlementAmount > 0) {
          if (interestDue > 0) {
            await postPaymentAllocation(tx, { tenantId: request.tenantId, hotelId: schedule.hotelId, paymentId: request.id, scheduleId: schedule.id, allocationType: "INTEREST", amount: interestDue });
          }
          if (principalDue > 0) {
            await postPaymentAllocation(tx, { tenantId: request.tenantId, hotelId: schedule.hotelId, paymentId: request.id, scheduleId: schedule.id, allocationType: "PRINCIPAL", amount: principalDue });
          }
          if (principalDue > 0) {
            await postScheduleSettlementJournal(tx, { tenantId: request.tenantId, hotelId: schedule.hotelId, scheduleId: schedule.id, paymentId: request.id, principalAmount: principalDue });
          }
          // Only principal restores credit; interest never increases the
          // hotel's available facility.
          if (invoice.orderId && principalDue > 0) {
            await releaseCreditPrincipal(tx, { tenantId: request.tenantId, hotelId: schedule.hotelId, orderId: invoice.orderId, principalAmount: principalDue, actorId: actor.id, actorRole: actor.platformRole, reason: "SETTLED" });
          }
        }
      }
    }
    return true;
  });
  if (!changed) return NextResponse.json({ error: "FUNDING_REFERRAL_CHANGED" }, { status: 409 });
  return NextResponse.json({ updated: true, status: body.status, moneyMoved: false });
}
