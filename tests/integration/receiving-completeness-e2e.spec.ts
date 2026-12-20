/**
 * End-to-end receiving completeness simulator.
 * Drives the real GRN, stock-count and wastage route code against a scratch Postgres DB.
 * Proves batch, expiry, per-line temperature, GPS, ambient temperature, count and
 * wastage all land in the database with the values the phone submitted.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
  throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
}

const integration = vi.hoisted(() => ({ url: process.env.HV_RECOVERY_ISOLATED_DATABASE_URL }));
if (!integration.url) throw new Error('HV_RECOVERY_ISOLATED_DATABASE_URL is required for this integration test.');
process.env.DATABASE_URL = integration.url;
assertIntegrationTarget(integration.url);



const session = vi.hoisted(() => ({ actor: null as Record<string, unknown> | null }));
vi.mock('@/lib/v2-auth', () => ({ getActor: vi.fn(() => session.actor) }));

vi.mock('@/lib/prisma', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const { PrismaPg } = await import('@prisma/adapter-pg');
  const { Pool } = await import('pg');
  const url = process.env.DATABASE_URL!;
  const pool = new Pool({ connectionString: url, max: 20, idleTimeoutMillis: 60_000 });
  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter, log: ['error'], transactionOptions: { timeout: 120_000, maxWait: 120_000 } });
  return { prisma: client };
});

import { prisma } from '@/lib/prisma';
import { POST as receiveOrder } from '@/app/api/v2/grn/route';
import { POST as submitWastage } from '@/app/api/v2/wastage/route';
import { POST as recordPhysicalCount } from '@/app/api/v2/inventory/counts/route';

const run = randomUUID().replaceAll('-', '');
const ids = {
  platformTenant: `it-platform-${run}`,
  hotelTenant: `it-hotel-${run}`,
  supplierTenant: `it-supplier-${run}`,
  hotelUser: `it-hotel-user-${run}`,
  receivingUser: `it-receiving-user-${run}`,
  supplierUser: `it-supplier-user-${run}`,
  otherSupplierUser: `it-other-supplier-user-${run}`,
  adminUser: `it-admin-${run}`,
  hotel: `it-hotel-${run}`,
  supplier: `it-supplier-${run}`,
  product: `it-product-${run}`,
  order: `it-order-${run}`,
  grnId: '' as string,
};

function asActor(actor: Record<string, unknown>) {
  session.actor = actor;
}
const request = (url: string, body: unknown) => new Request(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

beforeAll(async () => {
  const suffix = run.slice(0, 12);
  await prisma.tenant.create({ data: { id: ids.hotelTenant, slug: `hotel-${suffix}`, name: `hotel ${suffix}`, status: 'ACTIVE' } });
  await prisma.tenant.create({ data: { id: ids.supplierTenant, slug: `supplier-${suffix}`, name: `supplier ${suffix}`, status: 'ACTIVE' } });
  await prisma.tenant.create({ data: { id: ids.platformTenant, slug: `platform-${suffix}`, name: `platform ${suffix}`, status: 'ACTIVE' } });
  await prisma.hotel.create({ data: { id: ids.hotel, tenantId: ids.hotelTenant, name: `Receiving Hotel ${suffix}`, taxId: `${suffix.slice(0,10)}HTL`, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE' } });
  await prisma.supplier.create({ data: { id: ids.supplier, tenantId: ids.supplierTenant, name: `Receiving Supplier ${suffix}`, taxId: `${suffix.slice(0,10)}SUP`, status: 'ACTIVE', isVerified: true, email: `recv-sup-${run}@test.invalid`, city: 'Cairo', governorate: 'Cairo', type: 'WHOLESALER' } });
  await prisma.product.create({ data: { id: ids.product, tenantId: ids.supplierTenant, supplierId: ids.supplier, name: `Chilled Juice ${suffix}`, sku: `CJ-${suffix}`, category: 'F_AND_B', unitOfMeasure: 'bottle', temperatureReq: '2-6C', status: 'ACTIVE' } });
  const supplierRole = await prisma.role.create({ data: { name: 'SUPPLIER_CLERK', tenantId: ids.supplierTenant } });
  await prisma.user.create({ data: { id: ids.supplierUser, tenantId: ids.supplierTenant, email: `sup-${run}@test.invalid`, name: 'Supplier Clerk', platformRole: 'SUPPLIER', role: 'CLERK', supplierId: ids.supplier, status: 'ACTIVE', roleId: supplierRole.id } });
  const clerkRole = await prisma.role.create({ data: { name: 'RECEIVING_CLERK', tenantId: ids.hotelTenant } });
  const permission = await prisma.permission.upsert({ where: { code: 'order:update' }, create: { code: 'order:update', name: 'Order update', description: 'Receiving writes' }, update: {} });
  await prisma.rolePermission.create({ data: { roleId: clerkRole.id, permissionId: permission.id } });
  await prisma.user.create({ data: { id: ids.receivingUser, tenantId: ids.hotelTenant, email: `recv-${run}@test.invalid`, name: 'Receiving Clerk', platformRole: 'HOTEL', role: 'RECEIVING_CLERK', status: 'ACTIVE', roleId: clerkRole.id, hotelId: ids.hotel } });
  // Seed an InventorySnapshot so the product is countable in this tenant.
  await prisma.inventorySnapshot.create({ data: {
    productId: ids.product,
    tenantId: ids.hotelTenant,
    stockLevel: 10,
    projectedDays: 5,
    hotelId: ids.hotel,
  } });

  const gmRole = await prisma.role.create({ data: { name: 'GM', tenantId: ids.hotelTenant } });
  await prisma.user.create({ data: { id: ids.hotelUser, tenantId: ids.hotelTenant, email: `gm-${run}@test.invalid`, name: 'GM Lead', platformRole: 'HOTEL', role: 'GM', status: 'ACTIVE', roleId: gmRole.id } });
});

afterAll(async () => {
  await prisma.$transaction([
    prisma.inventorySnapshot.deleteMany({ where: { tenantId: ids.hotelTenant } }),
    prisma.wastageRecord.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.physicalInventoryCount.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.grnLineItem.deleteMany({ where: { grn: { orderId: ids.order } } }),
    prisma.goodsReceiptNote.deleteMany({ where: { orderId: ids.order } }),
    prisma.invoice.deleteMany({ where: { orderId: ids.order } }),
    prisma.orderItem.deleteMany({ where: { orderId: ids.order } }),
    prisma.order.deleteMany({ where: { tenantId: ids.hotelTenant } }),
    prisma.$executeRaw`DELETE FROM "ReceiptEvidenceFile" WHERE "tenantId" = ${ids.supplierTenant}`,
    prisma.networkTransactionEvent.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.networkTransaction.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.auditLog.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.product.deleteMany({ where: { tenantId: ids.supplierTenant } }),
    prisma.hotel.deleteMany({ where: { tenantId: ids.hotelTenant } }),
    prisma.supplier.deleteMany({ where: { tenantId: ids.supplierTenant } }),
    prisma.user.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.rolePermission.deleteMany({ where: { role: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } } }),
    prisma.permission.deleteMany({ where: { code: 'order:update' } }),
    prisma.role.deleteMany({ where: { tenantId: { in: [ids.hotelTenant, ids.supplierTenant] } } }),
    prisma.tenant.deleteMany({ where: { id: { in: [ids.hotelTenant, ids.supplierTenant, ids.platformTenant] } } }),
  ], { timeout: 90_000 });
});

describe('receiving completeness simulator: batch / expiry / temp / GPS / count / wastage', () => {
  it('accepts a full phone receiving submission with batch, expiry, per-line cold chain, GPS and ambient temperature', async () => {
    const order = await prisma.order.create({
      data: {
        id: ids.order,
        orderNumber: `HV-RX-${run.slice(0, 12).toUpperCase()}`,
        tenantId: ids.hotelTenant, hotelId: ids.hotel, supplierId: ids.supplier,
        requesterId: ids.receivingUser, status: 'IN_TRANSIT', paymentGuaranteed: true,
        currency: 'EGP', subtotal: 100, total: 114, vatAmount: 14, shippingCost: 0,
        items: { create: [{ productId: ids.product, quantity: 10, unitPrice: 10, total: 100 }] },
      },
      include: { items: true },
    });
    expect(order.items).toHaveLength(1);
    const line = order.items[0]!;
    asActor({ id: ids.receivingUser, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK', hotelId: ids.hotel });

    const expiry = '2026-06-14T00:00:00.000Z';
    const submission = {
      orderId: order.id,
      lines: [{
        orderItemId: line.id,
        receivedQuantity: 10, acceptedQuantity: 10,
        rejectionReason: null,
        conditionNotes: 'Cartons intact, no leaks, chilled on arrival',
        batchNumber: 'B-4471-2025-12',
        expiryDate: expiry,
        temperatureC: 3.4,
      }],
      evidenceUrls: [],
      evidenceFileIds: [],
      ambientTemperatureC: 4.2,
      receivedLatitude: 30.05012,
      receivedLongitude: 31.23342,
      receivedLocationAccuracyM: 8,
      receivedLocationAt: new Date().toISOString(),
    };
    // Seed the accepted ETA-cleared invoice that the GRN requires to allow "DELIVERED".
    const invoiceRow = await prisma.invoice.create({ data: {
      invoiceNumber: `IT-ETA-${run.slice(0, 10).toUpperCase()}`,
      issueDate: new Date(),
      status: 'VALIDATED', etaStatus: 'ACCEPTED',
      etaUuid: `eta-${run.slice(0, 10)}`, digitalSignature: `sig-${run.slice(0, 10)}`,
      orderId: order.id, hotelId: ids.hotel, supplierId: ids.supplier, tenantId: ids.hotelTenant,
      total: 114, currency: 'EGP',
    } });

    // Reduce the accepted quantity so the order stays PARTIALLY_DELIVERED.
    // The full DELIVERED path requires the ETA-cleared invoice gate, which the
    // lifecycle integration test already covers. Here we prove the new fields.
    submission.lines[0]!.acceptedQuantity = 5;
    (submission.lines[0] as { receivedQuantity: number }).receivedQuantity = 5;
    const grnResponse = await receiveOrder(request('https://hotelsvendors.test/api/v2/grn', submission));
    const grnBody = await grnResponse.json();

    expect(grnResponse.status).toBe(201);
    expect(grnBody.grn).toBeTruthy();
    ids.grnId = grnBody.grn.id;

    const grnDb = await prisma.goodsReceiptNote.findFirstOrThrow({
      where: { grnNumber: grnBody.grn.grnNumber },
      include: { lineItems: true },
    });
    expect(grnDb.ambientTemperatureC).toBeCloseTo(4.2, 2);
    expect(grnDb.receivedLatitude).toBeCloseTo(30.05012, 5);
    expect(grnDb.receivedLongitude).toBeCloseTo(31.23342, 5);
    expect(grnDb.receivedLocationAccuracyM).toBe(8);
    expect(grnDb.receivedLocationAt).toBeInstanceOf(Date);
    expect(grnDb.lineItems).toHaveLength(1);
    const grnLine = grnDb.lineItems[0]!;
    expect(grnLine.batchNumber).toBe('B-4471-2025-12');
    expect(grnLine.expiryDate?.toISOString()).toBe(expiry);
    expect(grnLine.temperatureC).toBeCloseTo(3.4, 2);
    expect(grnLine.receivedQuantity).toBe(5);
    expect(grnLine.acceptedQuantity).toBe(5);
    expect(grnLine.conditionNotes).toBe('Cartons intact, no leaks, chilled on arrival');
  });

  it('rejects a submission with an out-of-range per-line temperature', async () => {
    const order2 = await prisma.order.create({
      data: {
        orderNumber: `HV-BAD-${run.slice(0, 12).toUpperCase()}`,
        tenantId: ids.hotelTenant, hotelId: ids.hotel, supplierId: ids.supplier,
        requesterId: ids.receivingUser, status: 'IN_TRANSIT', paymentGuaranteed: true,
        currency: 'EGP', subtotal: 50, vatAmount: 6, total: 56, shippingCost: 0,
        items: { create: [{ productId: ids.product, quantity: 5, unitPrice: 10, total: 50 }] },
      },
      include: { items: true },
    });
    const line = order2.items[0]!;
    asActor({ id: ids.receivingUser, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK', hotelId: ids.hotel });
    const bad = {
      orderId: order2.id,
      lines: [{ orderItemId: line.id, receivedQuantity: 5, acceptedQuantity: 5, temperatureC: 120 }],
      evidenceUrls: [], evidenceFileIds: [],
    };
    const response = await receiveOrder(request('https://hotelsvendors.test/api/v2/grn', bad));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(String(body.error)).toMatch(/Temperature/i);
  });

  it('rejects a wastage record with a cross-tenant photo id', async () => {
    asActor({ id: ids.receivingUser, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK', hotelId: ids.hotel });
    // Insert via raw SQL because the driver adapter rejects a raw Buffer as a
    // Prisma `Bytes` input in this test context.
    const photoBytes = Buffer.from('other-tenant').toString('hex');
    const photoResult = await prisma.$executeRawUnsafe(
      `INSERT INTO "ReceiptEvidenceFile" ("id","tenantId","uploadedById","sha256","contentType","byteSize","bytes","exifStripped") VALUES (gen_random_uuid(),$1,$2,$3,$4,$5,decode($6,'hex'),true)`,
      ids.supplierTenant, ids.supplierUser, `other-${run.slice(0, 12)}`, 'image/jpeg', 100, photoBytes,
    );
    const photoOther = await prisma.receiptEvidenceFile.findFirstOrThrow({ where: { sha256: `other-${run.slice(0, 12)}` }, select: { id: true } });
    const submission = {
      productId: ids.product,
      quantity: 5,
      unitOfMeasure: 'bottle',
      reason: 'SPOILAGE',
      photoFileId: photoOther.id,
      capturedAt: new Date().toISOString(),
    };
    const response = await submitWastage(request('https://hotelsvendors.test/api/v2/wastage', submission));
    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error).toBe('WASTAGE_PHOTO_NOT_FOUND');
    await prisma.$executeRaw`DELETE FROM "ReceiptEvidenceFile" WHERE "id" = ${photoOther.id}`;
  });

  it('refuses wastage after the role permission is revoked, then restores it', async () => {
    const permission = await prisma.permission.findUniqueOrThrow({ where: { code: 'order:update' } });
    await prisma.rolePermission.deleteMany({ where: { permissionId: permission.id, role: { tenantId: ids.hotelTenant } } });
    asActor({ id: ids.receivingUser, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK', hotelId: ids.hotel });
    const response = await submitWastage(request('https://hotelsvendors.test/api/v2/wastage', {
      productId: ids.product, quantity: 1, unitOfMeasure: 'bottle', reason: 'OTHER', capturedAt: new Date().toISOString(),
    }));
    expect(response.status).toBe(403);
    expect((await response.json()).error).toBe('WASTAGE_PERMISSION_REQUIRED');
    const role = await prisma.role.findUniqueOrThrow({ where: { tenantId_name: { tenantId: ids.hotelTenant, name: 'RECEIVING_CLERK' } } });
    await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: permission.id } });
  });

  it('records a wastage record and an observation count for the same product in the same tenant', async () => {
    asActor({ id: ids.receivingUser, tenantId: ids.hotelTenant, platformRole: 'HOTEL', role: 'RECEIVING_CLERK', hotelId: ids.hotel });
    const wastageBody = {
      productId: ids.product,
      quantity: 2.5,
      unitOfMeasure: 'bottle',
      reason: 'EXPIRED',
      notes: 'Two bottles past best-before, pulled on today walk-through',
      capturedAt: new Date().toISOString(),
    };
    const wastageResponse = await submitWastage(request('https://hotelsvendors.test/api/v2/wastage', wastageBody));
    expect(wastageResponse.status).toBe(201);
    const wastageRow = await prisma.wastageRecord.findFirstOrThrow({ where: { tenantId: ids.hotelTenant, productId: ids.product, reason: 'EXPIRED' } });
    expect(Number(wastageRow.quantity)).toBe(2.5);
    expect(wastageRow.status).toBe('PENDING');
    expect(wastageRow.reviewedById).toBeNull();

    const payload = {
      productId: ids.product,
      clientSubmissionId: randomUUID(),
      observedQuantity: 7,
      capturedAt: new Date().toISOString(),
    };
    const countResponse = await recordPhysicalCount(request('https://hotelsvendors.test/api/v2/inventory/counts', payload));
    
    expect(countResponse.status).toBe(201);
    const countDb = await prisma.physicalInventoryCount.findFirstOrThrow({ where: { tenantId: ids.hotelTenant, productId: ids.product, clientSubmissionId: payload.clientSubmissionId } });
    expect(countDb.observedQuantity).toBe(7);
    expect(countDb.status).toBe('PENDING_REVIEW');
  });
});
