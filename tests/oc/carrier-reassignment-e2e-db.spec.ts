import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.OC_TEST_DATABASE_URL;
const describeDb = dbUrl ? describe : describe.skip;

describeDb('OC Step 2 carrier reassignment E2E (throwaway Postgres)', () => {
  let prisma: PrismaClient;
  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: dbUrl! } } });
    await prisma.$connect();
    // migration already applied to throwaway DB; table existence asserted implicitly by queries below.
    await prisma.$executeRawUnsafe('DELETE FROM "carrier_assignment_history"');
    await prisma.$executeRawUnsafe('DELETE FROM "contract_events" WHERE "orderId" LIKE \'oc2-%\'');
  });
  afterAll(async () => { await prisma?.$disconnect(); });

  it('reassigns after delivery and receipt still works', async () => {
    const tHotel = 'oc2-tenant-h'; const tCarrier1 = 'oc2-tenant-c1'; const tCarrier2 = 'oc2-tenant-c2';
    await prisma.tenant.createMany({ data: [
      { id: tHotel, name: 'OC2 Hotel', slug: 'oc2-hotel', type: 'HOTEL_GROUP' },
      { id: tCarrier1, name: 'OC2 Carrier1', slug: 'oc2-carrier1', type: 'SHIPPING_PROVIDER' },
      { id: tCarrier2, name: 'OC2 Carrier2', slug: 'oc2-carrier2', type: 'SHIPPING_PROVIDER' },
    ], skipDuplicates: true });
    await prisma.role.createMany({ data: [{ id: 'oc2-role-h', name: 'OC2_GM', tenantId: tHotel }, { id: 'oc2-role-c1', name: 'OC2_C1', tenantId: tCarrier1 }, { id: 'oc2-role-c2', name: 'OC2_C2', tenantId: tCarrier2 }], skipDuplicates: true });
    await prisma.user.createMany({ data: [
      { id: 'oc2-u-h', tenantId: tHotel, roleId: 'oc2-role-h', email: 'h@oc2.test', name: 'H', passwordHash: 'x', role: 'GM', platformRole: 'HOTEL' },
      { id: 'oc2-u-c1', tenantId: tCarrier1, roleId: 'oc2-role-c1', email: 'c1@oc2.test', name: 'C1', passwordHash: 'x', role: 'CLERK', platformRole: 'SHIPPING' },
      { id: 'oc2-u-c2', tenantId: tCarrier2, roleId: 'oc2-role-c2', email: 'c2@oc2.test', name: 'C2', passwordHash: 'x', role: 'CLERK', platformRole: 'SHIPPING' },
    ], skipDuplicates: true });
    await prisma.hotel.create({ data: { id: 'oc2-hotel', tenantId: tHotel, name: 'OC2 Hotel', taxId: 'OC2-TAX', city: 'Cairo', governorate: 'Cairo' } });
    await prisma.supplier.create({ data: { id: 'oc2-sup', tenantId: tHotel, name: 'OC2 Sup', taxId: 'OC2-SUP-TAX', city: 'Cairo', governorate: 'Cairo', email: 's@oc2.test', phone: '+201000000001' } });
    await prisma.product.create({ data: { id: 'oc2-prod', tenantId: tHotel, supplierId: 'oc2-sup', name: 'OC2 Prod', sku: 'OC2-SKU', category: 'F_AND_B', unitPrice: 10, currency: 'EGP' } });
    const order = await prisma.order.create({ data: { id: 'oc2-order-1', tenantId: tHotel, hotelId: 'oc2-hotel', supplierId: 'oc2-sup', requesterId: 'oc2-u-h', orderNumber: 'OC2-ORDER-1', status: 'DELIVERED', currency: 'EGP', subtotal: 100, vatAmount: 14, total: 114, items: { create: [{ productId: 'oc2-prod', quantity: 10, unitPrice: 10, total: 100 }] } }, include: { items: true } });
    await prisma.carrierProfile.createMany({ data: [
      { id: 'oc2-cp1', userId: 'oc2-u-c1', tenantId: tCarrier1, city: 'Cairo', governorate: 'Cairo' },
      { id: 'oc2-cp2', userId: 'oc2-u-c2', tenantId: tCarrier2, city: 'Cairo', governorate: 'Cairo' },
    ], skipDuplicates: true });
    await prisma.carrierOrderAssignment.create({ data: { id: 'oc2-as1', orderId: order.id, carrierProfileId: 'oc2-cp1', hotelTenantId: tHotel, carrierTenantId: tCarrier1, status: 'DELIVERED', assignedById: 'oc2-u-h', deliveredAt: new Date() } });

    const { reassignCarrier } = await import('@/lib/carriers/reassignment');
    const result = await reassignCarrier(prisma, { orderId: order.id, newCarrierProfileId: 'oc2-cp2', actorId: 'oc2-u-h', actorRole: 'ADMIN', reason: 'post-delivery correction' });
    expect(result.ok).toBe(true);
    expect((result as any).assignment.status).toBe('DELIVERED');

    const history = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "carrier_assignment_history" WHERE "orderId"=$1 ORDER BY "createdAt" ASC`, order.id);
    expect(history.length).toBe(1);
    expect(history[0].fromCarrierProfileId).toBe('oc2-cp1');
    expect(history[0].toCarrierProfileId).toBe('oc2-cp2');

    // Receipt still works after reassignment
    const grn = await prisma.goodsReceiptNote.create({ data: { id: 'oc2-grn-1', tenantId: tHotel, orderId: order.id, hotelId: 'oc2-hotel', supplierId: 'oc2-sup', receivedById: 'oc2-u-h', grnNumber: 'OC2-GRN-1', status: 'ACCEPTED', lineItems: { create: [{ orderItemId: order.items[0].id, productId: 'oc2-prod', orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }] } } });
    expect(grn.id).toBe('oc2-grn-1');

    const events = await prisma.$queryRawUnsafe<any[]>(`SELECT "type" FROM "contract_events" WHERE "orderId"=$1`, order.id);
    expect(events.map(e => e.type)).toContain('carrier.reassigned');
  });
});
