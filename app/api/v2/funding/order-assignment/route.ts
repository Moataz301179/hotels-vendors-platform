import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { orderStatusWriteGuard } from "@/lib/orders/order-state-service";
import { appendAuditEntry } from '@/lib/audit/tamper-proof';
import { appendNetworkTransactionEvent } from '@/lib/procurement/network-transaction-ledger';
import { dispatchReleaseIntent, persistReleaseIntent } from '@/lib/procurement/release-outbox';
import { notifyOrderTransition } from '@/lib/orders/notify';
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { FinancialAccessDeniedError, requireFinancialAccess } from '@/lib/auth/financial-access';
import { managedHotelTenants } from '@/lib/admin/managed-hotel-tenants';
import { networkLicenceEligibility } from '@/lib/funding/network-licence';
import {
  canAdminCorrectAssignment,
  canFunderDecideAssignment,
  canHotelApproverSelectFunder,
  HOTEL_APPROVER_ROLES,
} from '@/lib/funding/order-guarantee-workflow';

const selectInput = z.object({
  orderId: z.string().min(1),
  funderId: z.string().min(1),
}).strict();

const decisionInput = z.object({
  assignmentId: z.string().min(1),
  decision: z.enum(['ACCEPT', 'DECLINE']),
  reference: z.string().trim().min(4).max(120).optional(),
  reason: z.string().trim().min(3).max(500).optional(),
}).strict();

const correctionInput = z.object({
  assignmentId: z.string().min(1),
  reference: z.string().trim().min(4).max(120).optional(),
  reason: z.string().trim().max(500).optional(),
  correctionNote: z.string().trim().min(10).max(500),
}).strict();

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole === 'SUPPLIER') return NextResponse.json({ error: 'SUPPLIER_CANNOT_VIEW_FUNDER_INTERNALS' }, { status: 403 });
  if (!['HOTEL','FACTORING','ADMIN'].includes(actor.platformRole)) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  let where: Record<string, unknown>;
  if (actor.platformRole === 'FACTORING') where = { factoringCompanyId: actor.factoringCompanyId || '__unassigned__' };
  else if (actor.platformRole === 'ADMIN') {
    const tenants = await managedHotelTenants(actor.tenantId);
    if (!tenants) return NextResponse.json({ error: 'PLATFORM_TENANT_REQUIRED' }, { status: 403 });
    where = { tenantId: { in: tenants.map(tenant => tenant.id) } };
  } else where = { tenantId: actor.tenantId };
  const assignments = await prisma.orderFunderAssignment.findMany({
    where,
    include: {
      factoringCompany: { select: { name: true } },
      order: { select: { orderNumber: true, status: true, paymentGuaranteed: true, paymentGuaranteeReference: true } },
    },
    orderBy: { selectedAt: 'desc' },
    take: 100,
  });
  return NextResponse.json({ assignments }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'HOTEL') return NextResponse.json({ error: 'HOTEL_APPROVER_REQUIRED' }, { status: 403 });
  if (!HOTEL_APPROVER_ROLES.includes(actor.role as typeof HOTEL_APPROVER_ROLES[number])) return NextResponse.json({ error: 'HOTEL_APPROVER_REQUIRED' }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, 'order:approve');
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: 'ORDER_APPROVE_PERMISSION_REQUIRED' }, { status: 403 });
    throw error;
  }
  // Funding eligibility enforces the applicable tax and profile verification in
  // addition to the financing-readiness check below.
  try {
    await requireFinancialAccess(actor);
  } catch (error) {
    if (error instanceof FinancialAccessDeniedError) return NextResponse.json({ error: error.code }, { status: 403 });
    throw error;
  }
  const parsed = selectInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'ORDER_AND_FUNDER_REQUIRED' }, { status: 400 });

  const [order, readiness, funder] = await Promise.all([
    prisma.order.findFirst({
      where: { id: parsed.data.orderId, tenantId: actor.tenantId, deletedAt: null },
      select: { id: true, tenantId: true, supplierId: true, status: true, paymentGuaranteed: true, supplierAcceptedAt: true, orderNumber: true },
    }),
    prisma.funderReadinessCheck.findFirst({
      where: { tenantId: actor.tenantId, platformRole: 'HOTEL', route: 'PURCHASE_FINANCING' },
      orderBy: { createdAt: 'desc' },
      select: { verdict: true },
    }),
    prisma.factoringCompany.findFirst({
      where: { id: parsed.data.funderId, status: 'ACTIVE' },
      include: { networkLicence: true },
    }),
  ]);
  if (!order) return NextResponse.json({ error: 'ORDER_NOT_FOUND' }, { status: 404 });
  if (!canHotelApproverSelectFunder(actor, order, readiness?.verdict)) {
    return NextResponse.json({ error: 'FUNDER_SELECTION_NOT_AUTHORIZED', detail: 'The order must be supplier-accepted and hotel financing readiness must be complete.' }, { status: 409 });
  }
  if (!funder) return NextResponse.json({ error: 'NETWORK_FUNDER_NOT_FOUND' }, { status: 404 });
  const eligibility = networkLicenceEligibility(funder.networkLicence);
  if (!eligibility.selectable) return NextResponse.json({ error: eligibility.reason, message: 'This funder is not selectable because its FRA evidence or HV verification is incomplete.' }, { status: 409 });

  const result = await prisma.$transaction(async tx => {
    // audit A1: the single order-keyed advisory-lock derivation is
    // hashtextextended(orderId, 0) (wider PG-standard range) — keep every
    // orderId lock on this exact expression so the key space never splits.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${order.id}, 0))`;
    const pending = await tx.orderFunderAssignment.findFirst({ where: { orderId: order.id, status: 'PENDING' }, select: { id: true } });
    if (pending) return { error: 'FUNDER_DECISION_PENDING', status: 409 } as const;
    const assignment = await tx.orderFunderAssignment.create({ data: {
      orderId: order.id, tenantId: actor.tenantId, factoringCompanyId: funder.id, selectedById: actor.id,
    } });
    const selectionAuditId = await appendAuditEntry({ entityName: 'ORDER', entityId: order.id, actionType: 'UPDATE', tenantId: actor.tenantId,
      actorId: actor.id, actorRole: actor.platformRole, changes: { event: 'ORDER_FUNDER_SELECTED', assignmentId: assignment.id,
        factoringCompanyId: funder.id, funderName: funder.legalName || funder.name, licenceVerifiedOn: eligibility.hvVerifiedOn } }, tx);
    await appendNetworkTransactionEvent(tx, { tenantId: actor.tenantId, orderId: order.id, sourceEntityName: 'ORDER', sourceEntityId: order.id,
      eventType: 'UPDATED', actorId: actor.id, actorRole: actor.platformRole, verificationMethod: 'HOTEL_APPROVER_SELECTION',
      payload: { assignmentId: assignment.id, factoringCompanyId: funder.id }, auditLogId: selectionAuditId });
    return { assignment } as const;
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ assignment: result.assignment, message: 'Funder assignment recorded. The funder must accept or decline in its console.' }, { status: 201 });
}

export async function PATCH(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  const body = await request.json().catch(() => null);

  if (actor.platformRole === 'ADMIN') return correctAsAdmin(actor, body);
  if (actor.platformRole !== 'FACTORING') return NextResponse.json({ error: 'FUNDER_ASSIGNMENT_DECISION_REQUIRED' }, { status: 403 });
  const parsed = decisionInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_FUNDER_DECISION' }, { status: 400 });
  if (parsed.data.decision === 'ACCEPT' && !parsed.data.reference) return NextResponse.json({ error: 'FUNDER_REFERENCE_REQUIRED' }, { status: 400 });
  if (parsed.data.decision === 'DECLINE' && !parsed.data.reason) return NextResponse.json({ error: 'DECLINE_REASON_REQUIRED' }, { status: 400 });

  const result = await prisma.$transaction(async tx => {
    const assignment = await tx.orderFunderAssignment.findFirst({
      where: { id: parsed.data.assignmentId, factoringCompanyId: actor.factoringCompanyId || '__unassigned__' },
      include: { order: { select: { id: true, tenantId: true, supplierId: true, requesterId: true, orderNumber: true, status: true, paymentGuaranteed: true, supplierAcceptedAt: true } } },
    });
    if (!assignment) return { error: 'ASSIGNMENT_NOT_FOUND', status: 404 } as const;
    if (!canFunderDecideAssignment(actor, assignment)) return { error: 'FUNDER_NOT_ASSIGNED_TO_ORDER', status: 403 } as const;
    // audit A1: same orderId lock derivation as the selection path above.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${assignment.order.id}, 0))`;
    if (assignment.order.status !== 'SUPPLIER_ACCEPTED' || assignment.order.paymentGuaranteed) {
      return { error: 'ORDER_NOT_AWAITING_FUNDER_DECISION', status: 409 } as const;
    }
    const now = new Date();
    if (parsed.data.decision === 'DECLINE') {
      await tx.orderFunderAssignment.update({ where: { id: assignment.id }, data: { status: 'DECLINED', decidedById: actor.id, decidedAt: now, declineReason: parsed.data.reason } });
      await appendAuditEntry({ entityName: 'ORDER', entityId: assignment.order.id, actionType: 'UPDATE', tenantId: assignment.order.tenantId,
        actorId: actor.id, actorRole: actor.platformRole, changes: { event: 'FUNDER_DECLINED_ORDER', assignmentId: assignment.id, reason: parsed.data.reason } }, tx);
      return { decision: 'DECLINED' } as const;
    }

    await tx.orderFunderAssignment.update({ where: { id: assignment.id }, data: { status: 'ACCEPTED', funderReference: parsed.data.reference, decidedById: actor.id, decidedAt: now } });
    const changed = await tx.order.updateMany({
      where: { id: assignment.order.id, ...(orderStatusWriteGuard('SUPPLIER_ACCEPTED', 'CONFIRMED', false) as Record<string, unknown>), supplierAcceptedAt: { not: null } },
      data: { status: 'CONFIRMED', paymentGuaranteed: true, paymentGuaranteeMethod: 'FACTORING', paymentGuaranteeSetAt: now,
        paymentGuaranteeReference: parsed.data.reference, paymentGuaranteeFunderId: assignment.factoringCompanyId },
    });
    if (changed.count !== 1) return { error: 'ORDER_CHANGED_REFRESH', status: 409 } as const;
    const auditLogId = await appendAuditEntry({ entityName: 'ORDER', entityId: assignment.order.id, actionType: 'UPDATE', tenantId: assignment.order.tenantId,
      actorId: actor.id, actorRole: actor.platformRole, changes: { event: 'FUNDER_ACCEPTED_ORDER', assignmentId: assignment.id,
        paymentGuaranteeReference: parsed.data.reference, factoringCompanyId: assignment.factoringCompanyId, status: 'CONFIRMED' } }, tx);
    await appendNetworkTransactionEvent(tx, { tenantId: assignment.order.tenantId, orderId: assignment.order.id, sourceEntityName: 'ORDER', sourceEntityId: assignment.order.id,
      eventType: 'PAYMENT_GUARANTEE', actorId: actor.id, actorRole: actor.platformRole, verificationMethod: 'LICENSED_FUNDER_ACCEPTANCE',
      payload: { assignmentId: assignment.id, paymentGuaranteeReference: parsed.data.reference }, auditLogId });
    const intent = await persistReleaseIntent(tx, { tenantId: assignment.order.tenantId, userId: assignment.order.requesterId, orderId: assignment.order.id,
      orderReference: assignment.order.orderNumber, releasedById: actor.id, releasedByRole: actor.platformRole, channel: 'IN_APP' });
    return { decision: 'ACCEPTED', paymentGuaranteeReference: parsed.data.reference, releaseIntentId: intent.id,
      notification: { orderId: assignment.order.id, tenantId: assignment.order.tenantId, requesterId: assignment.order.requesterId,
        supplierId: assignment.order.supplierId, orderNumber: assignment.order.orderNumber, from: 'SUPPLIER_ACCEPTED', to: 'CONFIRMED' } } as const;
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  if (result.decision === 'ACCEPTED') {
    try { await dispatchReleaseIntent(prisma, result.releaseIntentId); } catch {}
    try { await notifyOrderTransition({ ...result.notification, actorId: actor.id, actorRole: actor.platformRole, allowExternal: false }); } catch {}
  }
  return NextResponse.json(result);
}

async function correctAsAdmin(actor: NonNullable<Awaited<ReturnType<typeof getActor>>>, body: unknown) {
  if (!canAdminCorrectAssignment(actor)) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });
  const parsed = correctionInput.safeParse(body);
  if (!parsed.success || (!parsed.data.reference && parsed.data.reason === undefined)) {
    return NextResponse.json({ error: 'CORRECTION_FIELDS_REQUIRED' }, { status: 400 });
  }
  const result = await prisma.$transaction(async tx => {
    const tenants = await managedHotelTenants(actor.tenantId);
    if (!tenants) return { error: 'PLATFORM_TENANT_REQUIRED', status: 403 } as const;
    const assignment = await tx.orderFunderAssignment.findFirst({ where: { id: parsed.data.assignmentId, tenantId: { in: tenants.map(tenant => tenant.id) } }, include: { order: { select: { paymentGuaranteed: true } } } });
    if (!assignment) return { error: 'ASSIGNMENT_NOT_FOUND', status: 404 } as const;
    if (assignment.status === 'ACCEPTED' && !parsed.data.reference) return { error: 'ACCEPTED_REFERENCE_REQUIRED', status: 400 } as const;
    const after = await tx.orderFunderAssignment.update({ where: { id: assignment.id }, data: {
      ...(parsed.data.reference ? { funderReference: parsed.data.reference } : {}),
      ...(parsed.data.reason !== undefined ? { declineReason: parsed.data.reason } : {}),
    } });
    if (assignment.status === 'ACCEPTED' && parsed.data.reference && assignment.order.paymentGuaranteed) {
      await tx.order.update({ where: { id: assignment.orderId }, data: { paymentGuaranteeReference: parsed.data.reference } });
    }
    await appendAuditEntry({ entityName: 'ORDER', entityId: assignment.orderId, actionType: 'UPDATE', tenantId: assignment.tenantId,
      actorId: actor.id, actorRole: actor.platformRole, changes: { event: 'ADMIN_CORRECTED_FUNDER_ASSIGNMENT',
        assignmentId: assignment.id, correctionNote: parsed.data.correctionNote, before: { funderReference: assignment.funderReference, declineReason: assignment.declineReason },
        after: { funderReference: after.funderReference, declineReason: after.declineReason } } }, tx);
    return { assignment: after } as const;
  });
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}
