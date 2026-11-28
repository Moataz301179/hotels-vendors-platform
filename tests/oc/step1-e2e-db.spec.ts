import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.OC_TEST_DATABASE_URL;
const describeDb = dbUrl ? describe : describe.skip;

describeDb('OC Step 1 throwaway Postgres E2E', () => {
  let prisma: PrismaClient;
  const tenantId = 'oc-tenant-1';
  const supplierTenantId = 'oc-supplier-tenant-1';
  const hotelId = 'oc-hotel-1';
  const supplierId = 'oc-supplier-1';
  const productId = 'oc-product-1';
  const orderId = 'oc-order-1';
  const invoiceId = 'oc-invoice-1';
  const grnId = 'oc-grn-1';
  let orderItemId = '';

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: dbUrl! } } });
    await prisma.$connect();
    // Clean OC-created rows for idempotent local reruns
    await prisma.$executeRawUnsafe('DELETE FROM "contract_events"');
    await prisma.$executeRawUnsafe('DELETE FROM "MatchException"');
    await prisma.$executeRawUnsafe('DELETE FROM "InvoiceMatch"');
    await prisma.$executeRawUnsafe('DELETE FROM "InvoiceLine"');
    await prisma.$executeRawUnsafe('DELETE FROM "GrnLineItem"');
    await prisma.$executeRawUnsafe('DELETE FROM "GoodsReceiptNote"');
    await prisma.$executeRawUnsafe('DELETE FROM "Invoice"');
    await prisma.$executeRawUnsafe('DELETE FROM "OrderItem"');
    await prisma.$executeRawUnsafe('DELETE FROM "Order"');
    await prisma.$executeRawUnsafe('DELETE FROM "Product"');
    await prisma.$executeRawUnsafe('DELETE FROM "Supplier"');
    await prisma.$executeRawUnsafe('DELETE FROM "Hotel"');
    await prisma.$executeRawUnsafe('DELETE FROM "User"');
    await prisma.$executeRawUnsafe('DELETE FROM "Tenant"');

    await prisma.tenant.createMany({ data: [
      { id: tenantId, name: 'OC Hotel Tenant', slug: 'oc-hotel-tenant', type: 'HOTEL_GROUP' },
      { id: supplierTenantId, name: 'OC Supplier Tenant', slug: 'oc-supplier-tenant', type: 'SUPPLIER' },
    ]});
    await prisma.role.create({ data: { id: 'oc-role-1', name: 'OC_HOTEL_MANAGER', tenantId } });
    await prisma.user.create({ data: { id: 'oc-user-1', tenantId, roleId: 'oc-role-1', email: 'buyer@oc.test', name: 'OC Buyer', passwordHash: 'x', role: 'GM', platformRole: 'HOTEL' } });
    await prisma.hotel.create({ data: { id: hotelId, tenantId, name: 'OC Hotel', taxId: 'OC-TAX-1', city: 'Cairo', governorate: 'Cairo' } });
    await prisma.supplier.create({ data: { id: supplierId, tenantId: supplierTenantId, name: 'OC Supplier', taxId: 'OC-SUP-TAX-1', city: 'Cairo', governorate: 'Cairo', email: 'supplier@oc.test', phone: '+201000000000' } });
    await prisma.product.create({ data: { id: productId, tenantId: supplierTenantId, supplierId, name: 'OC Water', sku: 'OC-SKU-1', category: 'F_AND_B', unitPrice: 10, currency: 'EGP' } });
    const order = await prisma.order.create({ data: {
      id: orderId, tenantId, hotelId, supplierId, requesterId: 'oc-user-1', orderNumber: 'OC-ORDER-1', status: 'DELIVERED',
      currency: 'EGP', subtotal: 100, shippingCost: 0, vatAmount: 14, total: 114,
      items: { create: [{ productId, quantity: 10, unitPrice: 10, total: 100 }] },
    }, include: { items: true } });
    orderItemId = order.items[0].id;
    await prisma.goodsReceiptNote.create({ data: {
      id: grnId, tenantId, orderId, hotelId, supplierId, receivedById: 'oc-user-1', grnNumber: 'GRN-OC-1', status: 'ACCEPTED',
      lineItems: { create: [{ orderItemId, productId, orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }] },
    }});
    await prisma.invoice.create({ data: {
      id: invoiceId, tenantId, hotelId, orderId, supplierId, invoiceNumber: 'INV-OC-1', currency: 'EGP',
      subtotal: 100, vatAmount: 14, total: 114, status: 'DRAFT', issueDate: new Date('2026-11-28T00:00:00Z'),
      invoiceLines: { create: [{ tenantId, orderId, productId, quantity: 10, unitPrice: 10 }] },
    }});
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('computes shadow invoice match, stores result, emits invoice.matched, and exposes contract views', async () => {
    const { computeAndStoreInvoiceMatch } = await import('@/lib/accounting/invoice-match-db');
    const result = await computeAndStoreInvoiceMatch({ invoiceId, tenantId, orderId, db: prisma });
    expect(result.computation.passed).toBe(true);

    const matches = await prisma.invoiceMatch.findMany({ where: { invoiceId, tenantId } });
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].status).toBe('SHADOW_MATCHED');

    const events = await prisma.$queryRawUnsafe<any[]>(`SELECT "type","orderId","hotelOrgId","supplierOrgId","actorRole","payload" FROM "contract_events" WHERE "orderId" = $1 ORDER BY "createdAt" ASC`, orderId);
    expect(events.some(e => e.type === 'invoice.matched')).toBe(true);
    const matched = events.find(e => e.type === 'invoice.matched');
    expect(matched.payload.currency).toBe('EGP');
    expect(matched.payload.grossPiastres).toBe(11400);
    expect(matched.payload.vatPiastres).toBe(1400);
    expect(matched.payload.orderNetPiastres).toBe(10000);

    const views = await prisma.$queryRawUnsafe<any[]>(`SELECT table_name FROM information_schema.views WHERE table_schema='public' AND table_name IN ('v_contract_orders','v_contract_receipts','v_contract_invoice_matches') ORDER BY table_name`);
    expect(views.map(v => v.table_name)).toEqual(['v_contract_invoice_matches','v_contract_orders','v_contract_receipts']);

    const vMatch = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "v_contract_invoice_matches" WHERE "invoiceId"=$1`, invoiceId);
    expect(vMatch.length).toBeGreaterThan(0);
    expect(vMatch[0].passed).toBe(true);
  });
});
