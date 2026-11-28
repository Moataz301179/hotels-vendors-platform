import { beforeEach, describe, expect, it, vi } from 'vitest';

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const FinancialAccessDeniedError = vi.hoisted(() => class FinancialAccessDeniedError extends Error { constructor(public code: string) { super(code); } });

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  financial: vi.fn(),
  hotel: vi.fn(),
  product: vi.fn(),
  evidence: vi.fn(),
  existingRfq: vi.fn(),
  existingOrder: vi.fn(),
  policyFindMany: vi.fn(),
  txRfqCreate: vi.fn(),
  txAccessCreate: vi.fn(),
  txQuoteCreate: vi.fn(),
  txOrderCreate: vi.fn(),
  audit: vi.fn(),
  netEvent: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock('@/lib/auth/financial-access', () => ({ requireFinancialAccess: m.financial, FinancialAccessDeniedError }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));
vi.mock('@/lib/procurement/network-transaction-ledger', () => ({ appendNetworkTransactionEvent: m.netEvent }));
vi.mock('@/lib/catalog/resolved-product-evidence', () => ({ hasResolvedProductEvidence: m.evidence }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    hotel: { findFirst: m.hotel },
    product: { findFirst: m.product },
    rfqRequest: { findFirst: m.existingRfq },
    order: { findFirst: m.existingOrder },
    procurementApprovalPolicy: { findMany: m.policyFindMany },
    $transaction: m.transaction,
  },
}));

import { POST as fixedPriceOrder } from '@/app/api/v2/orders/fixed-price/route';

const actor = { id: 'buyer-1', tenantId: 'tenant-1', platformRole: 'HOTEL', role: 'GM', departmentId: 'dept-1' };
const product = {
  id: 'prod-1', name: 'Bath Towels', status: 'ACTIVE', source: 'SUPPLIER_SYNC', sourceProvider: 'SUPPLIER', sourceKey: 'https://supplier.example/p/1',
  supplierId: 'sup-1', unitOfMeasure: 'piece', unitPrice: 100, currency: 'EGP', pricingMode: 'FIXED', minOrderQty: 1, rfqThresholdQty: null,
  supplier: { tenantId: 'sup-tenant', status: 'ACTIVE', isVerified: true },
};

function req(body: unknown, key = 'fixed-price-idempotency-key-001') {
  return new Request('https://hotelsvendors.com/api/v2/orders/fixed-price', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-idempotency-key': key },
    body: JSON.stringify(body),
  });
}

describe('fixed-price order endpoint', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(actor);
    m.permission.mockResolvedValue(undefined);
    m.financial.mockResolvedValue(undefined);
    m.hotel.mockResolvedValue({ id: 'hotel-1' });
    m.product.mockResolvedValue(product);
    m.evidence.mockResolvedValue(true);
    m.existingRfq.mockResolvedValue(null);
    m.policyFindMany.mockResolvedValue([{ id: 'policy-1', departmentId: 'dept-1', minAmount: null, maxAmount: null, primaryApproverId: 'approver-1', secondaryApproverId: null }]);
    m.audit.mockResolvedValue('audit-1');
    m.netEvent.mockResolvedValue(undefined);
    m.txRfqCreate.mockResolvedValue({ id: 'rfq-1', status: 'CONVERTED_TO_ORDER' });
    m.txAccessCreate.mockResolvedValue({ id: 'access-1' });
    m.txQuoteCreate.mockResolvedValue({ id: 'quote-1' });
    m.txOrderCreate.mockResolvedValue({ id: 'order-1', orderNumber: 'HV-ORDER1', supplierId: 'sup-1', status: 'PENDING_APPROVAL' });
    m.transaction.mockImplementation(async (fn: any) => fn({
      rfqRequest: { create: m.txRfqCreate },
      rfqSupplierAccess: { create: m.txAccessCreate },
      procurementQuote: { create: m.txQuoteCreate },
      order: { create: m.txOrderCreate },
    }));
  });

  it('creates fixed-price order once for same idempotency key', async () => {
    const first = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 2 }, 'same-key-fixed-price-001'));
    expect(first.status).toBe(201);

    m.existingRfq.mockResolvedValue({ id: 'rfq-1', status: 'CONVERTED_TO_ORDER' });
    m.existingOrder.mockResolvedValue({ id: 'order-1', orderNumber: 'HV-ORDER1', status: 'PENDING_APPROVAL' });
    const second = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 2 }, 'same-key-fixed-price-001'));

    expect(second.status).toBe(200);
    await expect(second.json()).resolves.toMatchObject({ idempotent: true, rfq: { id: 'rfq-1' }, order: { id: 'order-1' } });
    expect(m.transaction).toHaveBeenCalledTimes(1);
  });

  it('blocks ineligible catalog products', async () => {
    m.product.mockResolvedValue({ ...product, supplier: { ...product.supplier, isVerified: false } });
    const res = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 1 }, 'eligibility-block-key-001'));
    expect(res.status).toBe(422);
    await expect(res.json()).resolves.toMatchObject({ error: 'CATALOG_TRANSACTION_BLOCKED' });
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it('forces RFQ when hybrid quantity meets threshold', async () => {
    m.product.mockResolvedValue({ ...product, pricingMode: 'HYBRID', rfqThresholdQty: 10 });
    const res = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 10 }, 'hybrid-threshold-key-001'));
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toMatchObject({ error: 'FIXED_PRICE_NOT_AVAILABLE' });
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it('requires approval policy for department-scoped buyer', async () => {
    m.policyFindMany.mockResolvedValue([]);
    const res = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 2 }, 'approval-policy-key-001'));
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toMatchObject({ error: 'APPROVAL_POLICY_REQUIRED' });
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it('creates audit entry and order with fixed-price payload', async () => {
    const res = await fixedPriceOrder(req({ productId: 'prod-1', quantity: 2 }, 'audit-order-create-key-001'));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.order).toMatchObject({ id: 'order-1', orderNumber: 'HV-ORDER1' });
    expect(body.order.supplierId).toBeUndefined();

    expect(m.txOrderCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'PENDING_APPROVAL',
        tenantId: 'tenant-1',
        requesterId: 'buyer-1',
        procurementApprovalPolicyId: 'policy-1',
        deliveryInstructions: 'FIXED_PRICE_RFQ:rfq-1',
        subtotal: 200,
        total: 200,
      }),
    }));
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: 'ORDER',
      actionType: 'CREATED',
      actorId: 'buyer-1',
      changes: expect.objectContaining({ mode: 'FIXED_PRICE', productId: 'prod-1', quoteId: 'quote-1', rfqId: 'rfq-1' }),
    }), expect.anything());
    expect(m.netEvent).toHaveBeenCalled();
  });
});
