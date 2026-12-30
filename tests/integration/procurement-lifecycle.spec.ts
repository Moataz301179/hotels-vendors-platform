import { GET as dashboardGet } from '@/app/api/v2/dashboard/route';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
  throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
}

const integrationDatabaseUrl = process.env.DATABASE_URL;
if (!integrationDatabaseUrl) {
  throw new Error('Refusing to run database integration tests without DATABASE_URL.');
}
assertIntegrationTarget(integrationDatabaseUrl);

const session = vi.hoisted(() => ({ actor: null as Record<string, unknown> | null }));

vi.mock('@/lib/v2-auth', () => ({ getActor: vi.fn(() => session.actor) }));

import { prisma } from '@/lib/prisma';
import { POST as createRfq } from '@/app/api/v2/rfq/route';
import { POST as matchRequirement } from '@/app/api/v2/rfq/match/route';
import { POST as submitQuote } from '@/app/api/v2/quotes/route';
import { POST as acceptQuote } from '@/app/api/v2/quotes/accept/route';
import { GET as listOrders, PATCH as transitionOrder } from '@/app/api/v2/orders/route';
import { POST as assignOrderFunder, PATCH as decideOrderFunder } from '@/app/api/v2/funding/order-assignment/route';
import { POST as saveFunderEvidence } from '@/app/api/v2/funding/network-register/route';
import { POST as uploadSupplierStock } from '@/app/api/v2/supplier/stock/route';
import { GET as listSupplierFeeInvoices } from '@/app/api/v2/supplier/fee-invoices/route';
import { POST as receiveOrder } from '@/app/api/v2/grn/route';
import { POST as submitInvoice } from '@/app/api/v2/invoices/route';
import { POST as submitFundingReferral, PATCH as reconcileFundingReferral } from '@/app/api/v2/funding/route';
import { GET as listMarketplace } from '@/app/api/v2/marketplace/route';
import { GET as listRoleCatalog, POST as submitCatalogItem } from '@/app/api/v2/catalog/route';
import { PATCH as reviewCatalogItem } from '@/app/api/v2/admin/catalog-reviews/route';
import { POST as assignCarrier, PATCH as respondToCarrierAssignment } from '@/app/api/v2/carrier-assignments/route';
import { POST as createShipment, PATCH as transitionShipment } from '@/app/api/v2/shipments/route';

const run = randomUUID().replaceAll('-', '');
const ids = {
  platformTenant: `it-platform-${run}`,
  hotelTenant: `it-hotel-${run}`,
  supplierTenant: `it-supplier-${run}`,
  funderTenant: `it-funder-${run}`,
  carrierTenant: `it-carrier-${run}`,
  buyer: `it-buyer-${run}`,
  approver: `it-approver-${run}`,
  receiver: `it-receiver-${run}`,
  supplierUser: `it-supplier-user-${run}`,
  otherSupplierUser: `it-other-supplier-user-${run}`,
  admin: `it-admin-${run}`,
  funderUser: `it-funder-user-${run}`,
  carrierUser: `it-carrier-user-${run}`,
};

let supplierId = '';
let otherSupplierId = '';
let productId = '';
let departmentId = '';
let factoringCompanyId = '';
let carrierProfileId = '';

let requestSequence = 0;
const request = (url: string, body: unknown, method = 'POST') => new Request(url, {
  method,
  headers: { 'content-type': 'application/json', ...(url.endsWith('/api/v2/rfq') ? { 'x-idempotency-key': `integration-rfq-${run}-${++requestSequence}` } : {}) },
  body: JSON.stringify(body),
});

const fundingRequest = (body: unknown, method = 'POST') => new Request('https://hotelsvendors.test/api/v2/funding', {
  method,
  headers: { 'content-type': 'application/json', 'idempotency-key': `integration-funding-${run}` },
  body: JSON.stringify(body),
});

function asActor(actor: Record<string, unknown>) {
  session.actor = actor;
}

/**
 * This only models the state that the official ETA callback persists after a
 * successful signed submission. It is deliberately direct-to-DB because the
 * integration suite must prove the receiving gate without accepting a browser
 * supplied ETA UUID or signature.
 */
async function persistAcceptedEtaClearance(orderId: string) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { id: true, tenantId: true, hotelId: true, supplierId: true, total: true, currency: true },
  });
  const suffix = randomUUID();
  return prisma.invoice.create({
    data: {
      invoiceNumber: `IT-ETA-${run.slice(0, 12)}-${suffix.slice(0, 8)}`,
      issueDate: new Date(),
      status: 'VALIDATED',
      etaStatus: 'ACCEPTED',
      etaUuid: `eta-test-${suffix}`,
      digitalSignature: `test-callback-signature-${suffix}`,
      // The evidence gate proves amount and currency against this exact order.
      total: order.total,
      currency: order.currency,
      orderId: order.id,
      hotelId: order.hotelId,
      supplierId: order.supplierId,
      tenantId: order.tenantId,
    },
  });
}

describe('procurement lifecycle against the isolated database', () => {
  // The production-shaped Neon rehearsal branch has materially higher network
  // latency than the disposable local PostgreSQL CI service. Keep the test
  // fail-closed, but give setup enough time to create its isolated fixture
  // graph before lifecycle assertions begin.
  beforeAll(async () => {
    await prisma.tenant.createMany({ data: [
      { id: ids.platformTenant, name: `Platform ${run}`, slug: `it-platform-${run}`, type: 'PLATFORM', status: 'ACTIVE', taxId: `P${run.slice(0, 20)}`, verificationStatus: 'VERIFIED' },
      { id: ids.hotelTenant, name: `Hotel ${run}`, slug: `it-hotel-${run}`, type: 'HOTEL_GROUP', status: 'ACTIVE', taxId: `H${run.slice(0, 20)}`, verificationStatus: 'VERIFIED' },
      { id: ids.supplierTenant, name: `Supplier ${run}`, slug: `it-supplier-${run}`, type: 'SUPPLIER', status: 'ACTIVE', taxId: `S${run.slice(0, 20)}`, verificationStatus: 'VERIFIED' },
      { id: ids.funderTenant, name: `Funder ${run}`, slug: `it-funder-${run}`, type: 'FACTORING_COMPANY', status: 'ACTIVE', taxId: `F${run.slice(0, 20)}`, verificationStatus: 'VERIFIED' },
      { id: ids.carrierTenant, name: `Carrier ${run}`, slug: `it-carrier-${run}`, type: 'SHIPPING_PROVIDER', status: 'ACTIVE', taxId: `C${run.slice(0, 20)}`, verificationStatus: 'VERIFIED' },
    ] });

    const [hotelRole, supplierRole, adminRole, funderRole, carrierRole] = await Promise.all([
      prisma.role.create({ data: { name: `it-hotel-role-${run}`, tenantId: ids.hotelTenant } }),
      prisma.role.create({ data: { name: `it-supplier-role-${run}`, tenantId: ids.supplierTenant } }),
      prisma.role.create({ data: { name: `it-admin-role-${run}`, tenantId: ids.platformTenant } }),
      prisma.role.create({ data: { name: `it-funder-role-${run}`, tenantId: ids.funderTenant } }),
      prisma.role.create({ data: { name: `it-carrier-role-${run}`, tenantId: ids.carrierTenant } }),
    ]);

    const permissions = await Promise.all([
      prisma.permission.upsert({ where: { code: 'order:create' }, update: {}, create: { code: 'order:create', name: 'Create procurement requests' } }),
      prisma.permission.upsert({ where: { code: 'order:read' }, update: {}, create: { code: 'order:read', name: 'Read procurement orders' } }),
      prisma.permission.upsert({ where: { code: 'order:approve' }, update: {}, create: { code: 'order:approve', name: 'Approve procurement orders' } }),
      prisma.permission.upsert({ where: { code: 'order:confirm' }, update: {}, create: { code: 'order:confirm', name: 'Confirm procurement orders' } }),
      prisma.permission.upsert({ where: { code: 'order:update' }, update: {}, create: { code: 'order:update', name: 'Update procurement orders' } }),
      prisma.permission.upsert({ where: { code: 'quote:submit' }, update: {}, create: { code: 'quote:submit', name: 'Submit supplier quotes' } }),
    ]);
    const byCode = new Map(permissions.map((permission) => [permission.code, permission.id]));
    await prisma.rolePermission.createMany({
      data: [
        { roleId: hotelRole.id, permissionId: byCode.get('order:create')! },
        { roleId: hotelRole.id, permissionId: byCode.get('order:read')! },
        { roleId: hotelRole.id, permissionId: byCode.get('order:approve')! },
        { roleId: hotelRole.id, permissionId: byCode.get('order:update')! },
        { roleId: supplierRole.id, permissionId: byCode.get('quote:submit')! },
        { roleId: supplierRole.id, permissionId: byCode.get('order:read')! },
        { roleId: supplierRole.id, permissionId: byCode.get('order:confirm')! },
        { roleId: supplierRole.id, permissionId: byCode.get('order:update')! },
      ],
    });

    const hotel = await prisma.hotel.create({ data: { commercialReg: 'CR-INT', tenantId: ids.hotelTenant, name: 'Cairo Riverside Hotel', taxId: `HT${run.slice(0, 19)}`, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', riskTier: 'LOW' } });
    await prisma.creditFacility.create({ data: { tenantId: ids.hotelTenant, hotelId: hotel.id, status: 'ACTIVE' } });
    await prisma.creditLine.create({ data: { tenantId: ids.hotelTenant, hotelId: hotel.id, limit: 10_000_000, used: 0, status: 'ACTIVE', validFrom: new Date(), validTo: new Date(Date.now() + 365 * 86_400_000) } });
    const department = await prisma.department.create({ data: { tenantId: ids.hotelTenant, name: 'Lifecycle procurement', code: `IT-${run.slice(0, 12)}` } });
    departmentId = department.id;
    await prisma.departmentCategoryAccess.create({ data: { departmentId, category: 'GUEST_SUPPLIES' } });
    const supplier = await prisma.supplier.create({ data: { commercialReg: 'CR-INT', tenantId: ids.supplierTenant, name: 'Nile Hospitality Supplies', taxId: `ST${run.slice(0, 19)}`, email: `supplier-${run}@example.test`, website: 'https://supplier.example.test', city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', isVerified: true } });
    supplierId = supplier.id;
    const otherSupplier = await prisma.supplier.create({ data: { commercialReg: 'CR-INT', tenantId: ids.supplierTenant, name: 'Cairo Linen Company', taxId: `OT${run.slice(0, 19)}`, email: `other-supplier-${run}@example.test`, website: 'https://other-supplier.example.test', city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', isVerified: true } });
    otherSupplierId = otherSupplier.id;
    const product = await prisma.product.create({ data: { tenantId: ids.supplierTenant, supplierId, sku: `IT-${run}`, name: 'Hotel-grade bath towels', category: 'GUEST_SUPPLIES', status: 'ACTIVE', source: 'MANUAL', sourceProvider: 'SUPPLIER_SUBMISSION', sourceKey: 'https://supplier.example.test/products/lifecycle', images: JSON.stringify([{ url: 'https://supplier.example.test/images/lifecycle.jpg', sourceUrl: 'https://supplier.example.test/products/lifecycle' }]) } });
    productId = product.id;
    const factoringCompany = await prisma.factoringCompany.create({ data: { tenantId: ids.funderTenant, name: 'Sample Network Funder', taxId: `FT${run.slice(0, 19)}`, status: 'ACTIVE' } });
    factoringCompanyId = factoringCompany.id;
    await prisma.evidenceRecord.create({ data: { tenantId: ids.supplierTenant, entityId: product.id, entityName: 'PRODUCT', sourceUrl: 'https://supplier.example.test/products/lifecycle', sourceReference: 'integration fixture', provenanceClass: 'AUTHORIZED', status: 'RESOLVED' } });

    await prisma.user.createMany({ data: [
      { id: ids.buyer, email: `buyer-${run}@example.test`, name: 'Lifecycle buyer', role: 'GM', platformRole: 'HOTEL', tenantId: ids.hotelTenant, hotelId: hotel.id, departmentId, roleId: hotelRole.id },
      { id: ids.approver, email: `approver-${run}@example.test`, name: 'Lifecycle approver', role: 'GM', platformRole: 'HOTEL', tenantId: ids.hotelTenant, hotelId: hotel.id, roleId: hotelRole.id },
      { id: ids.receiver, email: `receiver-${run}@example.test`, name: 'Lifecycle receiver', role: 'RECEIVING_CLERK', platformRole: 'HOTEL', tenantId: ids.hotelTenant, hotelId: hotel.id, roleId: hotelRole.id },
      { id: ids.supplierUser, email: `supplier-user-${run}@example.test`, name: 'Lifecycle supplier', role: 'CLERK', platformRole: 'SUPPLIER', tenantId: ids.supplierTenant, supplierId, roleId: supplierRole.id },
      { id: ids.otherSupplierUser, email: `other-supplier-user-${run}@example.test`, name: 'Other lifecycle supplier', role: 'CLERK', platformRole: 'SUPPLIER', tenantId: ids.supplierTenant, supplierId: otherSupplierId, roleId: supplierRole.id },
      { id: ids.admin, email: `admin-${run}@example.test`, name: 'Lifecycle admin', role: 'OWNER', platformRole: 'ADMIN', tenantId: ids.platformTenant, roleId: adminRole.id },
      { id: ids.funderUser, email: `funder-${run}@example.test`, name: 'Lifecycle funder', role: 'OWNER', platformRole: 'FACTORING', tenantId: ids.funderTenant, factoringCompanyId, roleId: funderRole.id },
      { id: ids.carrierUser, email: `carrier-${run}@example.test`, name: 'Lifecycle carrier', role: 'LOGISTICS_COORDINATOR', platformRole: 'SHIPPING', tenantId: ids.carrierTenant, roleId: carrierRole.id },
    ] });
    const carrierProfile = await prisma.carrierProfile.create({ data: { userId: ids.carrierUser, tenantId: ids.carrierTenant, city: 'Cairo', governorate: 'Cairo', taxId: `CT${run.slice(0, 19)}`, zones: ['Cairo'], vehicleTypes: ['STANDARD'], status: 'VERIFIED', verifiedAt: new Date(), verifiedBy: ids.admin, documents: [] } });
    carrierProfileId = carrierProfile.id;

    await prisma.procurementApprovalPolicy.create({ data: { tenantId: ids.hotelTenant, departmentId, primaryApproverId: ids.approver, createdById: ids.approver } });
    await prisma.authorityRule.create({ data: { tenantId: ids.hotelTenant, role: 'GM', name: `Lifecycle approval ${run}`, action: 'APPROVE', minValue: 0, maxValue: 10_000_000, priority: 100, isActive: true } });
    await prisma.funderReadinessCheck.create({ data: { tenantId: ids.hotelTenant, userId: ids.approver, platformRole: 'HOTEL',
      route: 'PURCHASE_FINANCING', egyptianBusiness: true, etaEnrolled: true, verdict: 'READY_TO_APPLY' } });
    asActor({ id: ids.admin, tenantId: ids.platformTenant, platformRole: 'ADMIN', role: 'OWNER' });
    const evidenceResponse = await saveFunderEvidence(request('https://hotelsvendors.test/api/v2/funding/network-register', {
      funderId: factoringCompanyId, expectedUpdatedAt: null, fraLegalNameAr: 'جهة تمويل تجريبية', fraLegalNameEn: 'Lifecycle sample funder',
      fraLicenceNumber: 123456, fraLicensedActivity: 'FACTORING', fraLicenceDate: new Date('2024-01-01').toISOString(),
      fraCompanyNumber: 'SAMPLE-COMPANY', fraSourceUrl: 'https://fra.gov.eg/register/sample', fraDecisionNumber: 'SAMPLE-1', fraDecisionYear: 2024,
      hvRecheckDue: new Date(Date.now() + 30 * 86_400_000).toISOString(), hvStatus: 'VERIFIED',
    }));
    expect(evidenceResponse.status).toBe(200);
  }, 90_000);

  afterAll(async () => {
    // The isolated database is disposable. Removing test tenants would cascade into
    // AuditLog, whose append-only trigger deliberately rejects DELETE operations.
    await prisma.$disconnect();
  }, 90_000);

  it('blocks hotel sourcing until tax verification is complete', async () => {
    const beforeCount = await prisma.rfqRequest.count({ where: { tenantId: ids.hotelTenant } });
    await prisma.tenant.update({ where: { id: ids.hotelTenant }, data: { verificationStatus: 'PENDING' } });

    try {
      asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
      const response = await createRfq(request('https://hotelsvendors.test/api/v2/rfq', { productId, quantity: 1 }));

      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toEqual({ error: 'TAX_ID_VERIFICATION_REQUIRED' });
      await expect(prisma.rfqRequest.count({ where: { tenantId: ids.hotelTenant } })).resolves.toBe(beforeCount);
    } finally {
      await prisma.tenant.update({ where: { id: ids.hotelTenant }, data: { verificationStatus: 'VERIFIED' } });
    }
  });

  it('blocks supplier commercial responses until tax verification is complete', async () => {
    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const rfqResponse = await createRfq(request('https://hotelsvendors.test/api/v2/rfq', { productId, quantity: 2 }));
    expect(rfqResponse.status).toBe(201);
    const { rfq } = await rfqResponse.json() as { rfq: { id: string } };
    await prisma.tenant.update({ where: { id: ids.supplierTenant }, data: { verificationStatus: 'PENDING' } });

    try {
      asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
      const response = await submitQuote(request('https://hotelsvendors.test/api/v2/quotes', { rfqId: rfq.id, unitPrice: 100, quantity: 2, deliveryFee: 10, taxAmount: 14, leadTimeDays: 2 }));

      expect(response.status).toBe(403);
      await expect(response.json()).resolves.toEqual({ error: 'TAX_ID_VERIFICATION_REQUIRED' });
      await expect(prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfq.id }, select: { status: true } })).resolves.toEqual({ status: 'PENDING' });
    } finally {
      await prisma.tenant.update({ where: { id: ids.supplierTenant }, data: { verificationStatus: 'VERIFIED' } });
    }
  });

  it('shows hotels only supplier products with resolved source evidence and owned media', async () => {
    const unresolved = await prisma.product.create({
      data: {
        tenantId: ids.supplierTenant,
        supplierId,
        sku: `UNRESOLVED-${run}`,
        name: 'Unreviewed lifecycle product',
        category: 'GUEST_SUPPLIES',
        status: 'ACTIVE',
        source: 'MANUAL',
        sourceProvider: 'SUPPLIER_SUBMISSION',
        sourceKey: 'https://supplier.example.test/products/unreviewed',
        images: JSON.stringify(['https://supplier.example.test/images/unreviewed.jpg']),
      },
    });
    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });

    const response = await listMarketplace(new Request('https://hotelsvendors.test/api/v2/marketplace'));

    expect(response.status).toBe(200);
    const { products } = await response.json() as { products: Array<{ id: string; images: string[] }> };
    expect(products).toContainEqual(expect.objectContaining({ id: productId, images: [`/api/v2/catalog/products/${productId}/images/0`] }));
    expect(products).not.toContainEqual(expect.objectContaining({ id: unresolved.id }));

    const roleCatalog = await listRoleCatalog();
    const { products: roleProducts } = await roleCatalog.json() as { products: Array<{ id: string }> };
    expect(roleProducts).toContainEqual(expect.objectContaining({ id: productId }));
    expect(roleProducts).not.toContainEqual(expect.objectContaining({ id: unresolved.id }));
  });

  it('moves a supplier-owned product from submission through review into a hotel RFQ', async () => {
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const submittedResponse = await submitCatalogItem(request('https://hotelsvendors.test/api/v2/catalog', {
      name: 'Cotton banquet napkin',
      sku: `REVIEWED-${run}`,
      category: 'GUEST_SUPPLIES',
      unitOfMeasure: 'piece',
      unitPrice: null,
      stockQuantity: 24,
      imageUrl: 'https://supplier.example.test/images/reviewed-towel.jpg',
      imageSourceUrl: 'https://supplier.example.test/products/reviewed-towel',
    }));
    expect(submittedResponse.status).toBe(201);
    const { product } = await submittedResponse.json() as { product: { id: string } };

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const beforeReview = await listMarketplace(new Request('https://hotelsvendors.test/api/v2/marketplace'));
    expect((await beforeReview.json() as { products: Array<{ id: string }> }).products).not.toContainEqual(expect.objectContaining({ id: product.id }));

    asActor({ id: ids.admin, tenantId: ids.platformTenant, platformRole: 'ADMIN', role: 'OWNER' });
    const reviewResponse = await reviewCatalogItem(request('https://hotelsvendors.test/api/v2/admin/catalog-reviews', {
      productId: product.id,
      decision: 'APPROVE',
      reviewNote: 'Verified supplier-owned towel media and product source page.',
      verification: {
        productId: product.id,
        checkedAt: new Date().toISOString(),
        ok: true,
        error: null,
        source: { url: 'https://supplier.example.test/products/reviewed-towel', status: 200, finalUrl: 'https://supplier.example.test/products/reviewed-towel', contentType: 'text/html', bytes: 1024, referenceFound: true, matchedOn: 'sku' },
        image: { url: 'https://supplier.example.test/images/reviewed-towel.jpg', status: 200, finalUrl: 'https://supplier.example.test/images/reviewed-towel.jpg', contentType: 'image/jpeg', bytes: 1024 },
      },
    }, 'PATCH'));
    expect(reviewResponse.status).toBe(200);

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const afterReview = await listMarketplace(new Request('https://hotelsvendors.test/api/v2/marketplace'));
    const { products } = await afterReview.json() as { products: Array<{ id: string; images: string[] }> };
    expect(products).toContainEqual(expect.objectContaining({ id: product.id, images: [`/api/v2/catalog/products/${product.id}/images/0`] }));

    const rfqResponse = await createRfq(request('https://hotelsvendors.test/api/v2/rfq', { productId: product.id, quantity: 3 }));
    expect(rfqResponse.status).toBe(201);
  });

  it('persists request, quote, order, payment gate, approval, dispatch, and receipt', async () => {
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const stockPreview = await uploadSupplierStock(request('https://hotelsvendors.test/api/v2/supplier/stock', { source: 'EXCEL', mode: 'PREVIEW', items: [{ sku: `IT-${run}`, supplierSku: `IT-${run}`, barcode: '1234567890', quantity: 4, unitOfMeasure: 'piece', location: 'Cairo warehouse', creditPrice: 100, cashPrice: 88 }] }));
    expect(stockPreview.status).toBe(200);
    const { previewHash } = await stockPreview.json() as { previewHash: string };
    const stockSave = await uploadSupplierStock(request('https://hotelsvendors.test/api/v2/supplier/stock', { source: 'EXCEL', mode: 'CONFIRM', expectedPreviewHash: previewHash, items: [{ sku: `IT-${run}`, supplierSku: `IT-${run}`, barcode: '1234567890', quantity: 4, unitOfMeasure: 'piece', location: 'Cairo warehouse', creditPrice: 100, cashPrice: 88 }] }));
    expect(stockSave.status).toBe(200);
    await expect(prisma.supplierStock.count({ where: { tenantId: ids.supplierTenant, supplierId, supplierSku: `IT-${run}` } })).resolves.toBe(1);

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const rfqResponse = await createRfq(request('https://hotelsvendors.test/api/v2/rfq', { productId, quantity: 4 }));
    expect(rfqResponse.status).toBe(201);
    const { rfq } = await rfqResponse.json() as { rfq: { id: string } };

    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const quoteResponse = await submitQuote(request('https://hotelsvendors.test/api/v2/quotes', { rfqId: rfq.id, unitPrice: 100, quantity: 4, deliveryFee: 20, taxAmount: 56, leadTimeDays: 2, creditPrice: 100, cashPrice: 88 }));
    expect(quoteResponse.status).toBe(201);
    const { quote } = await quoteResponse.json() as { quote: { id: string } };

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const orderResponse = await acceptQuote(request('https://hotelsvendors.test/api/v2/quotes/accept', { quoteId: quote.id, exceptionReason: 'Urgent maintenance requirement requires early selection.' }));
    expect(orderResponse.status).toBe(201);
    const { order } = await orderResponse.json() as { order: { id: string } };
    const storedApprovalPolicy = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { departmentId: true, procurementApprovalPolicyId: true, approvalPolicySnapshot: true } });
    expect(storedApprovalPolicy.departmentId).toBe(departmentId);
    expect(storedApprovalPolicy.procurementApprovalPolicyId).not.toBeNull();
    expect(storedApprovalPolicy.approvalPolicySnapshot).toMatchObject({ requiredApproverIds: [ids.approver] });

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'APPROVED' }, 'PATCH'))).status).toBe(403);

    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'APPROVED' }, 'PATCH'))).status).toBe(200);

    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const checkSupplierQueue = async (reason?: string) => {
      const dashboard = await (await dashboardGet()).json();
      const tasks = dashboard.supplier.items.filter((item: {kind:string}) => item.kind === 'order');
      expect(dashboard.metrics.orders).toBe(tasks.length);
      const task = tasks.find((item: {id:string}) => item.id === order.id);
      if (reason) expect(task).toMatchObject({reason, href:'/orders?order='+order.id});
      else expect(task).toBeUndefined();
    };
    await checkSupplierQueue('Accept order');
    const focusedOrder = new Request('https://hotelsvendors.test/api/v2/orders?order=' + order.id);
    expect((await (await listOrders(focusedOrder)).json()).orders.map((o:{id:string})=>o.id)).toEqual([order.id]);
    for (const binding of [null, otherSupplierId]) {
      asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole:'SUPPLIER', role:'CLERK', supplierId:binding });
      await checkSupplierQueue();
      expect((await (await listOrders(focusedOrder)).json()).orders).toEqual([]);
    }
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'SUPPLIER_ACCEPTED' }, 'PATCH'))).status).toBe(200);
    await expect(prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true, supplierAcceptedById: true, supplierAcceptedAt: true, paymentGuaranteed: true } })).resolves.toMatchObject({ status: 'SUPPLIER_ACCEPTED', supplierAcceptedById: ids.supplierUser, supplierAcceptedAt: expect.any(Date), paymentGuaranteed: false });

    asActor({ id: ids.admin, tenantId: ids.platformTenant, platformRole: 'ADMIN', role: 'OWNER' });
    expect((await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }))).status).toBe(403);
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    expect((await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }))).status).toBe(403);
    asActor({ id: ids.receiver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK' });
    expect((await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }))).status).toBe(403);

    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    const firstAssignmentResponse = await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }));
    expect(firstAssignmentResponse.status).toBe(201);
    const { assignment: firstAssignment } = await firstAssignmentResponse.json() as { assignment: { id: string } };
    asActor({ id: ids.funderUser, tenantId: ids.funderTenant, platformRole: 'FACTORING', role: 'OWNER', factoringCompanyId });
    expect((await decideOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { assignmentId: firstAssignment.id, decision: 'DECLINE', reason: 'Sample decline to prove reselection.' }, 'PATCH'))).status).toBe(200);
    await expect(prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true, paymentGuaranteed: true } })).resolves.toEqual({ status: 'SUPPLIER_ACCEPTED', paymentGuaranteed: false });

    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    const secondAssignmentResponse = await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }));
    expect(secondAssignmentResponse.status).toBe(201);
    const { assignment: funderAssignment } = await secondAssignmentResponse.json() as { assignment: { id: string } };
    await expect(prisma.invoice.count({ where: { orderId: order.id } })).resolves.toBe(0);
    asActor({ id: ids.funderUser, tenantId: ids.funderTenant, platformRole: 'FACTORING', role: 'OWNER', factoringCompanyId });
    const guaranteeReference = 'FND-2026-0001';
    expect((await decideOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { assignmentId: funderAssignment.id, decision: 'ACCEPT', reference: guaranteeReference }, 'PATCH'))).status).toBe(200);
    await expect(prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true, paymentGuaranteed: true, paymentGuaranteeReference: true } })).resolves.toEqual({ status: 'CONFIRMED', paymentGuaranteed: true, paymentGuaranteeReference: guaranteeReference });
    await expect(prisma.invoice.count({ where: { orderId: order.id } })).resolves.toBe(0);

    const orderMoney = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { subtotal: true, shippingCost: true, vatAmount: true, total: true } });
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    await checkSupplierQueue(); // Confirmed, awaiting ETA clearance.
    const invoiceResponse = await submitInvoice(request('https://hotelsvendors.test/api/v2/invoices', {
      invoiceNumber: `IT-INV-${run.slice(0, 12)}`, orderId: order.id,
      subtotal: Number(orderMoney.subtotal) + Number(orderMoney.shippingCost ?? 0), vatAmount: Number(orderMoney.vatAmount), total: Number(orderMoney.total),
    }));
    expect(invoiceResponse.status).toBe(201);
    const { invoice } = await invoiceResponse.json() as { invoice: { id: string; status: string; etaStatus: string; orderId: string } };
    expect(invoice).toMatchObject({ status: 'DRAFT', etaStatus: 'PENDING', orderId: order.id });
    await prisma.invoice.update({ where: { id: invoice.id }, data: { status: 'VALIDATED', etaStatus: 'ACCEPTED', etaUuid: `eta-funding-${run}`, digitalSignature: `provider-signature-${run}`, taxInvoiceVerified: true } });

    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    const assignmentResponse = await assignCarrier(request('https://hotelsvendors.test/api/v2/carrier-assignments', { orderId: order.id, carrierProfileId }));
    expect(assignmentResponse.status).toBe(201);
    const { assignment } = await assignmentResponse.json() as { assignment: { id: string } };

    asActor({ id: ids.carrierUser, tenantId: ids.carrierTenant, platformRole: 'SHIPPING', role: 'LOGISTICS_COORDINATOR' });
    expect((await respondToCarrierAssignment(request('https://hotelsvendors.test/api/v2/carrier-assignments', { id: assignment.id, status: 'ACCEPTED' }, 'PATCH'))).status).toBe(200);
    const shipmentResponse = await createShipment(request('https://hotelsvendors.test/api/v2/shipments', { orderIds: [order.id], corridor: 'Cairo hotel delivery', truckType: 'STANDARD', originHub: 'Vendor dispatch', destinationHub: 'Hotel receiving' }));
    expect(shipmentResponse.status).toBe(201);
    const { shipment } = await shipmentResponse.json() as { shipment: { id: string } };
    for (const transition of [
      { status: 'PICKED_UP' },
      { status: 'IN_TRANSIT' },
      { status: 'DELIVERED', evidenceUrls: ['https://carrier.example.test/proof/lifecycle-delivery.jpg'] },
    ]) {
      expect((await transitionShipment(request('https://hotelsvendors.test/api/v2/shipments', { id: shipment.id, ...transition }, 'PATCH'))).status).toBe(200);
    }

    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    await checkSupplierQueue('Record dispatch');
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'IN_TRANSIT', estimatedDelivery: new Date(Date.now() + 86_400_000).toISOString() }, 'PATCH'))).status).toBe(200);

    const line = await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id }, select: { id: true, productId: true } });
    asActor({ id: ids.receiver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK' });
    const receiptPayload = { orderId: order.id, shipmentId: shipment.id, receivedLatitude: 30.0444, receivedLongitude: 31.2357, receivedLocationAccuracyM: 12, receivedLocationAt: new Date().toISOString(), lines: [{ orderItemId: line.id, productId: line.productId, receivedQuantity: 4, acceptedQuantity: 4, conditionNotes: 'Accepted at receiving dock' }], evidenceUrls: ['https://supplier.example.test/receipts/lifecycle.jpg'] };
    await expect(prisma.supplierFeeInvoice.count({ where: { orderId: order.id } })).resolves.toBe(0);
    const receiptResponse = await receiveOrder(request('https://hotelsvendors.test/api/v2/grn', receiptPayload));
    expect(receiptResponse.status).toBe(201);
    const feeDocument = await prisma.supplierFeeInvoice.findFirstOrThrow({ where: { orderId: order.id } });
    expect({ supplierId: feeDocument.supplierId, feeBase: Number(feeDocument.feeBase), appliedRate: Number(feeDocument.appliedRate), feeAmount: Number(feeDocument.feeAmount), currency: feeDocument.currency })
      .toEqual({ supplierId, feeBase: 400, appliedRate: 2, feeAmount: 8, currency: 'EGP' });
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    await checkSupplierQueue(); // Delivered through the receipt workflow.
    const supplierFees = await listSupplierFeeInvoices();
    expect(supplierFees.status).toBe(200);
    await expect(supplierFees.json()).resolves.toMatchObject({ invoices: [expect.objectContaining({ id: feeDocument.id, feeBase: '400', feeAmount: '8' })] });
    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    expect((await listSupplierFeeInvoices()).status).toBe(403);
    const hotelOrders = await listOrders(new Request('https://hotelsvendors.test/api/v2/orders'));
    const hotelOrderView = (await hotelOrders.json() as { orders: Array<Record<string, unknown>> }).orders.find(row => row.id === order.id);
    expect(hotelOrderView).toMatchObject({ total: '476' });
    expect(hotelOrderView).not.toHaveProperty('feeBase');
    expect(hotelOrderView).not.toHaveProperty('appliedFeeRate');
    expect(hotelOrderView).not.toHaveProperty('feeAmount');

    asActor({ id: ids.otherSupplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId: otherSupplierId });
    const otherSupplierInvoiceNumber = `IT-INV-OTHER-${run.slice(0, 12)}`;
    const otherSupplierInvoiceResponse = await submitInvoice(request('https://hotelsvendors.test/api/v2/invoices', {
      invoiceNumber: otherSupplierInvoiceNumber,
      orderId: order.id,
      subtotal: 420,
      vatAmount: 58.8,
      total: 478.8,
    }));
    expect(otherSupplierInvoiceResponse.status).toBe(409);
    await expect(prisma.invoice.count({ where: { orderId: order.id, invoiceNumber: otherSupplierInvoiceNumber } })).resolves.toBe(0);

    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const fundingResponse = await submitFundingReferral(fundingRequest({ invoiceId: invoice.id, factoringCompanyId, requestedAmount: 400 }));
    expect(fundingResponse.status).toBe(201);
    const { referral } = await fundingResponse.json() as { referral: { id: string } };
    const replayResponse = await submitFundingReferral(fundingRequest({ invoiceId: invoice.id, factoringCompanyId, requestedAmount: 400 }));
    expect(replayResponse.status).toBe(200);
    await expect(replayResponse.json()).resolves.toMatchObject({ idempotentReplay: true, moneyMoved: false });

    asActor({ id: ids.funderUser, tenantId: ids.funderTenant, platformRole: 'FACTORING', role: 'OWNER', factoringCompanyId });
    for (const transition of [
      { status: 'UNDER_REVIEW' },
      { status: 'APPROVED' },
      { status: 'DISBURSED', externalReference: `provider-disbursement-${run}` },
      { status: 'SETTLED', externalReference: `provider-settlement-${run}` },
    ]) {
      const response = await reconcileFundingReferral(fundingRequest({ id: referral.id, ...transition }, 'PATCH'));
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({ updated: true, status: transition.status, moneyMoved: false });
    }
    await expect(prisma.factoringRequest.findUniqueOrThrow({ where: { id: referral.id }, select: { status: true, disbursedAt: true, settledAt: true } })).resolves.toMatchObject({ status: 'SETTLED', disbursedAt: expect.any(Date), settledAt: expect.any(Date) });
    await expect(prisma.auditLog.findMany({ where: { tenantId: ids.hotelTenant, entityId: referral.id, entityName: 'FACTORING_REQUEST' } })).resolves.toHaveLength(5);

    const [storedOrder, storedRfq, storedQuote, storedInvoice, receipts, auditRecords] = await Promise.all([
      prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } }),
      prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfq.id } }),
      prisma.procurementQuote.findUniqueOrThrow({ where: { id: quote.id } }),
      prisma.invoice.findFirstOrThrow({ where: { orderId: order.id, invoiceNumber: `IT-INV-${run.slice(0, 12)}` } }),
      prisma.goodsReceiptNote.findMany({ where: { orderId: order.id, tenantId: ids.hotelTenant } }),
      prisma.auditLog.findMany({ where: { tenantId: ids.hotelTenant, entityId: order.id } }),
    ]);
    expect(storedRfq.status).toBe('CONVERTED_TO_ORDER');
    expect(storedQuote.status).toBe('ACCEPTED');
    expect(storedOrder.status).toBe('DELIVERED');
    expect(storedOrder.paymentGuaranteed).toBe(true);
    expect(storedOrder.items[0]?.receivedQuantity).toBe(4);
    expect(storedInvoice.paymentStatus).toBe('UNPAID');
    expect(receipts).toHaveLength(1);
    expect(receipts[0]?.shipmentId).toBe(shipment.id);
    await expect(prisma.carrierOrderAssignment.findUniqueOrThrow({ where: { id: assignment.id }, select: { status: true, deliveredAt: true, deliveryEvidence: true } })).resolves.toMatchObject({ status: 'DELIVERED', deliveredAt: expect.any(Date), deliveryEvidence: ['https://carrier.example.test/proof/lifecycle-delivery.jpg'] });
    await expect(prisma.evidenceRecord.findMany({ where: { tenantId: ids.hotelTenant, entityId: receipts[0]!.id, entityName: 'GOODS_RECEIPT_NOTE', sourceUrl: 'https://supplier.example.test/receipts/lifecycle.jpg' } })).resolves.toHaveLength(1);
    await expect(prisma.auditLog.findFirst({ where: { tenantId: ids.hotelTenant, entityId: receipts[0]!.id, entityName: 'GOODS_RECEIPT_NOTE', actionType: 'CREATED' }, select: { changes: true } })).resolves.toMatchObject({ changes: expect.objectContaining({ orderId: order.id, evidenceRecordIds: expect.any(Array) }) });
    expect(auditRecords.length).toBeGreaterThanOrEqual(5);

    const ledger = await prisma.networkTransaction.findUniqueOrThrow({
      where: { orderId: order.id },
      include: { events: { orderBy: { recordedAt: 'asc' } } },
    });
    expect(ledger.rootRfqId).toBe(rfq.id);
    expect(ledger.eventCount).toBe(ledger.events.length);
    expect(ledger.events.length).toBeGreaterThanOrEqual(5);
    expect(ledger.latestEventHash).toBe(ledger.events.at(-1)?.hash);
    expect(ledger.events[0]?.previousHash).toBe('genesis');
    for (let index = 1; index < ledger.events.length; index += 1) {
      expect(ledger.events[index]?.previousHash).toBe(ledger.events[index - 1]?.hash);
    }
    // The disposable CI projection is initialized with Prisma db push because
    // an older SQLite-era migration cannot replay into a blank PostgreSQL
    // service. That projection cannot install SQL-only triggers. The Neon
    // recovery-branch rehearsal keeps this check enabled and proves the real
    // migration-installed append-only control before deployment.
    if (process.env.HV_EXPECT_NETWORK_LEDGER_IMMUTABILITY !== '0') {
      await expect(prisma.networkTransactionEvent.update({
        where: { id: ledger.events[0]!.id },
        data: { hash: 'tampered' },
      })).rejects.toThrow(/append-only/i);
    }
  }, 90_000);

  it('moves an unlisted hotel requirement through Product Intelligence matching before supplier disclosure', async () => {
    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const queuedResponse = await createRfq(request('https://hotelsvendors.test/api/v2/rfq', { itemName: 'Hotel-grade bath towel', unitOfMeasure: 'piece', quantity: 5, deliveryLocation: 'Cairo receiving dock' }));
    expect(queuedResponse.status).toBe(201);
    const { rfq } = await queuedResponse.json() as { rfq: { id: string } };
    const queued = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfq.id }, select: { productId: true, supplierId: true, matchingStatus: true } });
    expect(queued).toEqual({ productId: null, supplierId: null, matchingStatus: 'QUEUED' });

    asActor({ id: ids.admin, tenantId: ids.platformTenant, platformRole: 'ADMIN', role: 'OWNER' });
    const matchResponse = await matchRequirement(request('https://hotelsvendors.test/api/v2/rfq/match', { tenantId: ids.hotelTenant, rfqId: rfq.id, productId }));
    expect(matchResponse.status).toBe(200);
    const matched = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfq.id }, select: { productId: true, supplierId: true, matchingStatus: true } });
    expect(matched).toEqual({ productId, supplierId: null, matchingStatus: 'MATCHED' });
    await expect(prisma.rfqSupplierAccess.findFirst({ where: { rfqId: rfq.id, supplierId, hotelTenantId: ids.hotelTenant, supplierTenantId: ids.supplierTenant, revokedAt: null } })).resolves.not.toBeNull();

    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const quoteResponse = await submitQuote(request('https://hotelsvendors.test/api/v2/quotes', { rfqId: rfq.id, unitPrice: 110, quantity: 5, deliveryFee: 25, taxAmount: 77, leadTimeDays: 3 }));
    expect(quoteResponse.status).toBe(201);
    const { quote } = await quoteResponse.json() as { quote: { id: string } };

    asActor({ id: ids.buyer, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM', departmentId });
    const orderResponse = await acceptQuote(request('https://hotelsvendors.test/api/v2/quotes/accept', { quoteId: quote.id, exceptionReason: 'Urgent receiving requirement requires early selection.' }));
    expect(orderResponse.status).toBe(201);
    const { order } = await orderResponse.json() as { order: { id: string } };

    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'APPROVED' }, 'PATCH'))).status).toBe(200);
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'SUPPLIER_ACCEPTED' }, 'PATCH'))).status).toBe(200);
    asActor({ id: ids.approver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'GM' });
    const funderSelection = await assignOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { orderId: order.id, funderId: factoringCompanyId }));
    expect(funderSelection.status).toBe(201);
    const { assignment: funderAssignment } = await funderSelection.json() as { assignment: { id: string } };
    asActor({ id: ids.funderUser, tenantId: ids.funderTenant, platformRole: 'FACTORING', role: 'OWNER', factoringCompanyId });
    expect((await decideOrderFunder(request('https://hotelsvendors.test/api/v2/funding/order-assignment', { assignmentId: funderAssignment.id, decision: 'ACCEPT', reference: 'FND-2026-0002' }, 'PATCH'))).status).toBe(200);
    const matchedMoney = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { subtotal: true, shippingCost: true, vatAmount: true, total: true } });
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    const matchedInvoiceResponse = await submitInvoice(request('https://hotelsvendors.test/api/v2/invoices', { invoiceNumber: `IT-MATCHED-INV-${run.slice(0, 12)}`, orderId: order.id,
      subtotal: Number(matchedMoney.subtotal) + Number(matchedMoney.shippingCost ?? 0), vatAmount: Number(matchedMoney.vatAmount), total: Number(matchedMoney.total) }));
    expect(matchedInvoiceResponse.status).toBe(201);
    const { invoice: matchedInvoice } = await matchedInvoiceResponse.json() as { invoice: { id: string } };
    await prisma.invoice.update({ where: { id: matchedInvoice.id }, data: { status: 'VALIDATED', etaStatus: 'ACCEPTED', etaUuid: `eta-matched-${run}`, digitalSignature: `matched-signature-${run}`, taxInvoiceVerified: true } });
    asActor({ id: ids.supplierUser, tenantId: ids.supplierTenant, platformRole: 'SUPPLIER', role: 'CLERK', supplierId });
    expect((await transitionOrder(request('https://hotelsvendors.test/api/v2/orders', { id: order.id, status: 'IN_TRANSIT', estimatedDelivery: new Date(Date.now() + 86_400_000).toISOString() }, 'PATCH'))).status).toBe(200);
    const line = await prisma.orderItem.findFirstOrThrow({ where: { orderId: order.id }, select: { id: true, productId: true } });
    asActor({ id: ids.receiver, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK' });
    const receiptPayload = { orderId: order.id, receivedLatitude: 30.0444, receivedLongitude: 31.2357, receivedLocationAccuracyM: 12, receivedLocationAt: new Date().toISOString(), lines: [{ orderItemId: line.id, productId: line.productId, receivedQuantity: 5, acceptedQuantity: 5, conditionNotes: 'Matched requirement received' }] };
    expect((await receiveOrder(request('https://hotelsvendors.test/api/v2/grn', receiptPayload))).status).toBe(201);
    await expect(prisma.order.findUniqueOrThrow({ where: { id: order.id }, select: { status: true, paymentGuaranteed: true } })).resolves.toEqual({ status: 'DELIVERED', paymentGuaranteed: true });
    await expect(prisma.supplierFeeInvoice.count({ where: { orderId: order.id } })).resolves.toBe(1);
  }, 90_000);
});
