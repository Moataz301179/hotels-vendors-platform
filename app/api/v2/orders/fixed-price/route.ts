import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';
import { appendNetworkTransactionEvent } from '@/lib/procurement/network-transaction-ledger';
import { costBreakdown } from '@/lib/procurement/pre-spend';
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { FinancialAccessDeniedError, requireFinancialAccess } from '@/lib/auth/financial-access';
import { hasResolvedProductEvidence } from '@/lib/catalog/resolved-product-evidence';
import { evaluateCatalogTransaction } from '@/lib/catalog/transaction-eligibility';
import { emitOrderCreated } from '@/lib/events/workflow-hooks';

const input = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(1_000_000),
  notes: z.string().trim().max(2000).optional(),
});
const idempotencyKeyPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{15,191}$/;

export async function POST(req: Request) {
  const user = await getActor();
  if (!user) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (user.platformRole !== 'ADMIN') { try { await (await import('@/lib/auth/eligibility')).requireActiveEligibility(user.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!['HOTEL', 'ADMIN'].includes(user.platformRole)) return NextResponse.json({ error: 'HOTEL_ROLE_REQUIRED' }, { status: 403 });
  try { await requirePermission({ userId: user.id, tenantId: user.tenantId, platformRole: user.platformRole }, 'order:create'); }
  catch (error) { if (error instanceof PermissionDeniedError) return NextResponse.json({ error: 'ORDER_CREATE_PERMISSION_REQUIRED' }, { status: 403 }); throw error; }
  try { await requireFinancialAccess(user); }
  catch (error) { if (error instanceof FinancialAccessDeniedError) return NextResponse.json({ error: error.code }, { status: 403 }); throw error; }

  const idempotencyKey = req.headers.get('x-idempotency-key')?.trim() ?? '';
  if (!idempotencyKeyPattern.test(idempotencyKey)) return NextResponse.json({ error: 'IDEMPOTENCY_KEY_REQUIRED' }, { status: 400 });
  const existing = await prisma.rfqRequest.findFirst({ where: { tenantId: user.tenantId, buyerId: user.id, idempotencyKey, deletedAt: null }, select: { id: true, status: true } });
  if (existing) {
    const order = await prisma.order.findFirst({ where: { tenantId: user.tenantId, requesterId: user.id, deliveryInstructions: `FIXED_PRICE_RFQ:${existing.id}`, deletedAt: null }, select: { id: true, orderNumber: true, status: true } });
    return NextResponse.json({ rfq: existing, order, idempotent: true });
  }

  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'productId and positive integer quantity are required' }, { status: 400 });
  const { productId, quantity, notes } = parsed.data;

  const [hotel, product] = await Promise.all([
    prisma.hotel.findFirst({ where: { tenantId: user.tenantId, status: 'ACTIVE', deletedAt: null }, select: { id: true } }),
    prisma.product.findFirst({ where: { id: productId, deletedAt: null }, select: { id: true, name: true, status: true, source: true, sourceProvider: true, sourceKey: true, supplierId: true, unitOfMeasure: true, unitPrice: true, currency: true, pricingMode: true, minOrderQty: true, rfqThresholdQty: true, supplier: { select: { tenantId: true, status: true, isVerified: true } } } }),
  ]);
  if (!hotel) return NextResponse.json({ error: 'An active hotel profile is required' }, { status: 409 });
  if (!product) return NextResponse.json({ error: 'PRODUCT_NOT_FOUND' }, { status: 404 });
  const eligibility = evaluateCatalogTransaction({ ...product, hasResolvedEvidence: await hasResolvedProductEvidence(prisma, product) });
  if (!eligibility.eligible) return NextResponse.json({ error: 'CATALOG_TRANSACTION_BLOCKED', ...eligibility }, { status: 422 });

  const unitPrice = product.unitPrice === null ? null : Number(product.unitPrice);
  const canFixed = (product.pricingMode === 'FIXED' || (product.pricingMode === 'HYBRID' && (!product.rfqThresholdQty || quantity < product.rfqThresholdQty))) && Number.isFinite(unitPrice) && (unitPrice as number) > 0;
  if (!canFixed) return NextResponse.json({ error: 'FIXED_PRICE_NOT_AVAILABLE', message: 'This item requires an RFQ at the selected quantity.' }, { status: 409 });
  if (product.minOrderQty && quantity < product.minOrderQty) return NextResponse.json({ error: 'MIN_ORDER_QTY_REQUIRED', minOrderQty: product.minOrderQty }, { status: 409 });

  const costs = costBreakdown({ unitPrice, quantity, deliveryFee: 0, taxAmount: 0 });
  if (costs.totalCost === null) return NextResponse.json({ error: 'INVALID_FIXED_PRICE' }, { status: 409 });

  const policyCandidates = user.departmentId ? await prisma.procurementApprovalPolicy.findMany({ where: { tenantId: user.tenantId, isActive: true, deletedAt: null, OR: [{ departmentId: user.departmentId }, { departmentId: null }], AND: [{ OR: [{ minAmount: null }, { minAmount: { lte: costs.totalCost } }] }, { OR: [{ maxAmount: null }, { maxAmount: { gte: costs.totalCost } }] }] }, orderBy: { createdAt: 'asc' }, select: { id: true, departmentId: true, minAmount: true, maxAmount: true, primaryApproverId: true, secondaryApproverId: true } }) : [];
  const policy = policyCandidates.sort((a, b) => Number(Boolean(b.departmentId)) - Number(Boolean(a.departmentId)))[0];
  if (user.departmentId && !policy) return NextResponse.json({ error: 'APPROVAL_POLICY_REQUIRED' }, { status: 409 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const rfq = await tx.rfqRequest.create({
        data: {
          buyerId: user.id, productId: product.id, supplierId: null, catalogItemId: product.id,
          requestedQty: quantity, targetPrice: unitPrice as number, responseDeadline: new Date(),
          procurementMethod: 'FIXED_PRICE', status: 'CONVERTED_TO_ORDER',
          notes: notes || undefined, idempotencyKey, tenantId: user.tenantId,
        },
      });
      await tx.rfqSupplierAccess.create({ data: { rfqId: rfq.id, supplierId: product.supplierId, productId: product.id, hotelTenantId: user.tenantId, supplierTenantId: product.supplier.tenantId, grantedById: user.id } as any });
      const quote = await tx.procurementQuote.create({
        data: {
          rfqId: rfq.id, tenantId: user.tenantId, supplierId: product.supplierId, buyerId: user.id, productId: product.id,
          unitPrice: unitPrice as number, quantity, currency: product.currency || 'EGP', deliveryFee: 0, taxAmount: 0,
          notes: notes || 'Fixed-price catalog purchase', status: 'ACCEPTED',
          factoringDecision: 'NOT_FACTORABLE', factoringDecisionReason: 'Fixed-price catalog purchase',
        },
      });
      const created = await tx.order.create({
        data: {
          orderNumber: 'HV-' + crypto.randomUUID().slice(0, 12).toUpperCase(), tenantId: user.tenantId, hotelId: hotel.id,
          supplierId: product.supplierId, requesterId: user.id, departmentId: user.departmentId || undefined,
          procurementApprovalPolicyId: policy?.id,
          approvalPolicySnapshot: policy ? { policyId: policy.id, departmentId: policy.departmentId, primaryApproverId: policy.primaryApproverId, secondaryApproverId: policy.secondaryApproverId, requiredApproverIds: [policy.primaryApproverId, ...(policy.secondaryApproverId ? [policy.secondaryApproverId] : [])] } : undefined,
          status: 'PENDING_APPROVAL', currency: product.currency || 'EGP', subtotal: costs.productCost, shippingCost: 0, vatAmount: 0, total: costs.totalCost,
          deliveryInstructions: `FIXED_PRICE_RFQ:${rfq.id}`,
          items: { create: { productId: product.id, quantity, unitPrice: unitPrice as number, total: costs.productCost } },
        },
      });
      const auditLogId = await appendAuditEntry({ entityName: 'ORDER', entityId: created.id, actionType: 'CREATED', tenantId: user.tenantId, actorId: user.id, actorRole: user.platformRole, changes: { mode: 'FIXED_PRICE', productId: product.id, quoteId: quote.id, rfqId: rfq.id, orderNumber: created.orderNumber, costs } }, tx);
      await appendNetworkTransactionEvent(tx, { tenantId: user.tenantId, rootRfqId: rfq.id, orderId: created.id, sourceEntityName: 'ORDER', sourceEntityId: created.id, eventType: 'CREATED', actorId: user.id, actorRole: user.platformRole, verificationMethod: 'FIXED_PRICE_CATALOG', payload: { mode: 'FIXED_PRICE', quoteId: quote.id, orderNumber: created.orderNumber, costs }, auditLogId });
      return { rfq, quote, order: created };
    });
    try { await emitOrderCreated(prisma, { orderId: result.order.id, actorRole: user.platformRole, eventId: `order:${result.order.id}:order.created` }); } catch (e) { console.error('[contract-events] order.created fixed-price failed', e); }
    const { supplierId, ...buyerOrder } = result.order;
    void supplierId;
    return NextResponse.json({ ...result, order: buyerOrder }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: string }).code === 'P2002') {
      const duplicate = await prisma.rfqRequest.findFirst({ where: { tenantId: user.tenantId, buyerId: user.id, idempotencyKey, deletedAt: null }, select: { id: true, status: true } });
      if (duplicate) {
        const order = await prisma.order.findFirst({ where: { tenantId: user.tenantId, requesterId: user.id, deliveryInstructions: `FIXED_PRICE_RFQ:${duplicate.id}`, deletedAt: null }, select: { id: true, orderNumber: true, status: true } });
        return NextResponse.json({ rfq: duplicate, order, idempotent: true });
      }
    }
    throw error;
  }
}
