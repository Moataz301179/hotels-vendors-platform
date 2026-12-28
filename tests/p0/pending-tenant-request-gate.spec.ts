import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});

const m = vi.hoisted(() => ({
  actor: vi.fn(), tenant: vi.fn(), hotel: vi.fn(), supplier: vi.fn(), product: vi.fn(),
  directoryProfile: vi.fn(), evidence: vi.fn(), evidenceList: vi.fn(), baseline: vi.fn(),
  rfqCreate: vi.fn(), rfqFind: vi.fn(), grantCreate: vi.fn(), audit: vi.fn(),
  permission: vi.fn(), transaction: vi.fn(),
}));

vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));
vi.mock('@/lib/procurement/network-transaction-ledger', () => ({ appendNetworkTransactionEvent: vi.fn() }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    tenant: { findFirst: m.tenant },
    hotel: { findFirst: m.hotel },
    supplier: { findFirst: m.supplier },
    product: { findFirst: m.product },
    directoryProfile: { findFirst: m.directoryProfile },
    evidenceRecord: { findFirst: m.evidence, findMany: m.evidenceList },
    contractRateBaseline: { findFirst: m.baseline },
    rfqRequest: { create: m.rfqCreate, findFirst: m.rfqFind },
    rfqSupplierAccess: { create: m.grantCreate },
    $transaction: m.transaction,
  },
}));

import { POST as createRfq } from '@/app/api/v2/rfq/route';
import {
  FinancialAccessDeniedError,
  pendingTenantRequestsEnabled,
  requireFinancialAccess,
} from '@/lib/auth/financial-access';

const FLAG = 'HV_ALLOW_PENDING_TENANT_REQUESTS';
const hotelActor = { id: 'buyer', tenantId: 'tenant', platformRole: 'HOTEL', role: 'GM' };

type TenantRow = { status: string; verificationStatus: string; taxId: string | null; deleted: boolean };
let tenantRow: TenantRow;
let hotelRow: { taxId: string } | null;

/** Applies the same filters the real query uses, so flag-off really matches nothing. */
function matchesTenant(where: Record<string, any>): boolean {
  if (tenantRow.deleted) return false;
  if (where.status && tenantRow.status !== where.status) return false;
  const verification = where.verificationStatus;
  if (typeof verification === 'string' && tenantRow.verificationStatus !== verification) return false;
  if (verification && Array.isArray(verification.in) && !verification.in.includes(tenantRow.verificationStatus)) return false;
  if (where.taxId && where.taxId.not !== undefined && (tenantRow.taxId === null || tenantRow.taxId === where.taxId.not)) return false;
  return true;
}

const request = () => new Request('https://x/api/v2/rfq', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-idempotency-key': 'pending-tenant-request-key-0001' },
  body: JSON.stringify({ productId: 'product', quantity: 2 }),
});
type TransactionCallback = (transaction: unknown) => unknown;

describe('pending tenant request path', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    delete process.env[FLAG];
    tenantRow = { status: 'ACTIVE', verificationStatus: 'PENDING', taxId: null, deleted: false };
    hotelRow = { taxId: '100-200' };
    m.actor.mockResolvedValue(hotelActor);
    m.permission.mockResolvedValue(undefined);
    m.tenant.mockImplementation(({ where }: { where: Record<string, any> }) => (matchesTenant(where) ? { id: where.id, verificationStatus: tenantRow.verificationStatus, taxId: tenantRow.taxId } : null));
    m.hotel.mockImplementation(({ where }: { where: Record<string, any> }) => {
      if (!hotelRow) return null;
      if (where.taxId && where.taxId.not !== undefined && hotelRow.taxId === where.taxId.not) return null;
      return { id: 'hotel', commercialReg: 'CR-100' };
    });
    m.supplier.mockResolvedValue({ id: 'supplier' });
    m.product.mockResolvedValue({ id: 'product', status: 'ACTIVE', source: 'SUPPLIER_SYNC', sourceProvider: null, sourceKey: 'https://supplier.example/product', supplierId: 'supplier', supplier: { tenantId: 'supplier-tenant', status: 'ACTIVE', isVerified: true } });
    m.directoryProfile.mockResolvedValue(null);
    m.evidence.mockResolvedValue({ id: 'evidence' });
    m.evidenceList.mockResolvedValue([]);
    m.baseline.mockResolvedValue(null);
    m.rfqFind.mockResolvedValue(null);
    m.rfqCreate.mockResolvedValue({ id: 'rfq' });
    m.grantCreate.mockResolvedValue({ id: 'grant' });
    m.audit.mockResolvedValue('audit');
    m.transaction.mockImplementation((callback: TransactionCallback) => callback({
      rfqRequest: { create: m.rfqCreate },
      rfqSupplierAccess: { create: m.grantCreate },
    }));
  });

  afterEach(() => { delete process.env[FLAG]; });

  it('keeps today behaviour when the flag is unset', async () => {
    expect(pendingTenantRequestsEnabled()).toBe(false);
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'TAX_ID_VERIFICATION_REQUIRED' });
    expect(m.tenant.mock.calls[0][0].where).toMatchObject({ status: 'ACTIVE', verificationStatus: 'VERIFIED', taxId: { not: null }, deletedAt: null });
    expect(m.rfqCreate).not.toHaveBeenCalled();
  });

  it('treats any value other than "true" as off', async () => {
    for (const value of ['1', 'yes', 'on', 'enabled', '']) {
      process.env[FLAG] = value;
      expect(pendingTenantRequestsEnabled()).toBe(false);
    }
    process.env[FLAG] = ' TRUE ';
    expect(pendingTenantRequestsEnabled()).toBe(true);
  });

  it('does not open the path for a caller that opts in while the flag is off', async () => {
    await expect(requireFinancialAccess({ tenantId: 'tenant', platformRole: 'HOTEL' }, { allowPendingTenantRequest: true }))
      .rejects.toBeInstanceOf(FinancialAccessDeniedError);
    expect(m.tenant.mock.calls[0][0].where).toMatchObject({ verificationStatus: 'VERIFIED' });
  });

  it('lets a pending tenant raise a request on its hotel row tax ID when the flag is on', async () => {
    process.env[FLAG] = 'true';
    const response = await createRfq(request());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ rfq: { id: 'rfq' } });
    expect(m.rfqCreate.mock.calls[0][0].data).toMatchObject({ tenantId: 'tenant', productId: 'product', requestedQty: 2, matchingStatus: 'MATCHED' });
    expect(m.tenant.mock.calls[0][0].where).toMatchObject({ status: 'ACTIVE', verificationStatus: { in: ['VERIFIED', 'PENDING'] } });
    expect(m.tenant.mock.calls[0][0].where).not.toHaveProperty('taxId');
    // The hotel row carries the tax ID the match is done against, so the pending path filters on it.
    expect(m.hotel.mock.calls[0][0].where).toMatchObject({ taxId: { not: '' } });
  });

  it('refuses a pending tenant whose hotel row has no tax ID, even with the flag on', async () => {
    process.env[FLAG] = 'true';
    hotelRow = { taxId: '' };
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'HOTEL_TAX_ID_VERIFICATION_REQUIRED' });
    expect(m.rfqCreate).not.toHaveBeenCalled();
  });

  it('still refuses a tenant that is not ACTIVE, even with the flag on', async () => {
    process.env[FLAG] = 'true';
    tenantRow = { status: 'SUSPENDED', verificationStatus: 'PENDING', taxId: null, deleted: false };
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'TAX_ID_VERIFICATION_REQUIRED' });
    expect(m.rfqCreate).not.toHaveBeenCalled();
  });

  it('still refuses a deleted tenant, even with the flag on', async () => {
    process.env[FLAG] = 'true';
    tenantRow = { status: 'ACTIVE', verificationStatus: 'PENDING', taxId: null, deleted: true };
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(m.rfqCreate).not.toHaveBeenCalled();
  });

  it('keeps the tax-ID requirement for a verified tenant that has no tax ID', async () => {
    process.env[FLAG] = 'true';
    tenantRow = { status: 'ACTIVE', verificationStatus: 'VERIFIED', taxId: null, deleted: false };
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'TAX_ID_VERIFICATION_REQUIRED' });
    expect(m.rfqCreate).not.toHaveBeenCalled();
  });

  it('keeps the hotel tax-ID requirement for a verified tenant whose hotel has none', async () => {
    process.env[FLAG] = 'true';
    tenantRow = { status: 'ACTIVE', verificationStatus: 'VERIFIED', taxId: '100-200', deleted: false };
    hotelRow = { taxId: '' };
    const response = await createRfq(request());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'HOTEL_TAX_ID_VERIFICATION_REQUIRED' });
    expect(m.hotel.mock.calls[0][0].where).toMatchObject({ taxId: { not: '' } });
  });

  it('changes nothing a verified tenant sees', async () => {
    tenantRow = { status: 'ACTIVE', verificationStatus: 'VERIFIED', taxId: '100-200', deleted: false };
    const withFlagOff = await createRfq(request());
    expect(withFlagOff.status).toBe(201);
    expect(m.hotel.mock.calls[0][0].where).toMatchObject({ taxId: { not: '' } });

    process.env[FLAG] = 'true';
    const withFlagOn = await createRfq(request());
    expect(withFlagOn.status).toBe(201);
    const hotelWheres = m.hotel.mock.calls.map((c) => c[0].where);
    expect(hotelWheres.some((w) => w && w.taxId && w.taxId.not === "")).toBe(true);
  });

  it('does not open the path for a supplier when the flag is on', async () => {
    process.env[FLAG] = 'true';
    await expect(requireFinancialAccess({ tenantId: 'tenant', platformRole: 'SUPPLIER', supplierId: 'supplier' }, { allowPendingTenantRequest: pendingTenantRequestsEnabled() }))
      .rejects.toBeInstanceOf(FinancialAccessDeniedError);
    // The relaxation is scoped to HOTEL, so a supplier tenant still has to be VERIFIED with a tax ID,
    // and a pending one never reaches its own supplier check.
    expect(m.tenant.mock.calls[0][0].where).toMatchObject({ verificationStatus: 'VERIFIED', taxId: { not: null } });
    expect(m.supplier).not.toHaveBeenCalled();
  });

  it('does not open the path for a caller that never opts in', async () => {
    process.env[FLAG] = 'true';
    await expect(requireFinancialAccess({ tenantId: 'tenant', platformRole: 'HOTEL' }))
      .rejects.toBeInstanceOf(FinancialAccessDeniedError);
    expect(m.tenant.mock.calls[0][0].where).toMatchObject({ verificationStatus: 'VERIFIED' });
  });
});
