import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

// ERP export acceptance against a disposable database: real route handler, real
// lib/v2-auth.ts, real RBAC, real Prisma, real file bytes. Only the Clerk
// identity provider is mocked, exactly as the RFQ cycle spec does. Scope: a
// schema-only database (prisma db push). It says nothing about production data.
if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
  throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
}
const integrationDatabaseUrl = process.env.DATABASE_URL;
if (!integrationDatabaseUrl) {
  throw new Error('Refusing to run database integration tests without DATABASE_URL.');
}
assertIntegrationTarget(integrationDatabaseUrl);
if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(new URL(integrationDatabaseUrl).hostname)) {
  throw new Error('Refusing to run the ERP export integration spec against a non-loopback database.');
}

const clerk = vi.hoisted(() => ({ userId: null as string | null, email: '' }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(async () => ({ userId: clerk.userId })),
  currentUser: vi.fn(async () => (clerk.userId ? {
    firstName: 'Test',
    lastName: 'Identity',
    unsafeMetadata: {},
    primaryEmailAddressId: 'primary',
    emailAddresses: [{ id: 'primary', emailAddress: clerk.email, verification: { status: 'verified' } }],
  } : null)),
}));

import { prisma } from '@/lib/prisma';
import { GET as exportGet } from '@/app/api/v2/orders/export/route';
import { ERP_EXPORT_COLUMNS } from '@/lib/erp/order-export';

const run = randomUUID().replaceAll('-', '');
const tag = (name: string) => `it-export-${name}-${run}`;
const url = (path: string) => `https://it.test${path}`;

type Who = { key: string; clerkId: string; email: string; tenant: string; user: string; role: string };
const mk = (key: string): Who => ({
  key, clerkId: tag(`clerk-${key}`), email: `${key}-${run}@it-export.test`, tenant: tag(`tenant-${key}`), user: tag(`user-${key}`), role: tag(`role-${key}`),
});
const who = { h1: mk('h1'), h2: mk('h2'), s1: mk('s1') };
const supplierId = tag('sup-s1');
const hotelId = { h1: tag('hotel-h1'), h2: tag('hotel-h2') };
const departmentId = tag('dept-h1');
const productId = { a: tag('prod-a'), b: tag('prod-b') };
const orderNumber = (suffix: string) => `IT-EXPORT-${suffix}-${run.slice(0, 8)}`;

const as = (p: Who) => { clerk.userId = p.clerkId; clerk.email = p.email; };
const download = async (p: Who, query: string) => {
  as(p);
  return exportGet(new Request(url(`/api/v2/orders/export?${query}`)));
};
const range = 'from=2026-11-01&to=2026-11-30';

describe.sequential('ERP export against the disposable database', () => {
  beforeAll(async () => {
    for (const [w, name, type] of [[who.h1, 'Hotel H1', 'HOTEL_GROUP'], [who.h2, 'Hotel H2', 'HOTEL_GROUP'], [who.s1, 'Supplier S1', 'SUPPLIER']] as const) {
      await prisma.tenant.create({ data: { id: w.tenant, name: `${name} ${run}`, slug: w.tenant, type, status: 'ACTIVE', taxId: `IT-TAX-${w.key}-${run.slice(0, 16)}`, verificationStatus: 'VERIFIED' } });
    }
    const read = await prisma.permission.upsert({ where: { code: 'order:read' }, update: {}, create: { code: 'order:read', name: 'order:read' } });
    for (const w of [who.h1, who.h2, who.s1]) {
      const role = await prisma.role.create({ data: { name: w.role, tenantId: w.tenant } });
      await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: read.id } });
    }
    await prisma.supplier.create({ data: { commercialReg: 'CR-INT', id: supplierId, name: `Supplier S1 ${run}`, taxId: `IT-SUP-${run.slice(0, 16)}`, city: 'Cairo', governorate: 'Cairo', email: who.s1.email, status: 'ACTIVE', isVerified: true, tenantId: who.s1.tenant } });
    await prisma.user.create({ data: { id: who.h1.user, email: who.h1.email, name: 'h1', platformRole: 'HOTEL', status: 'ACTIVE', tenantId: who.h1.tenant, roleId: (await prisma.role.findFirstOrThrow({ where: { name: who.h1.role } })).id, clerkUserId: who.h1.clerkId } });
    await prisma.user.create({ data: { id: who.h2.user, email: who.h2.email, name: 'h2', platformRole: 'HOTEL', status: 'ACTIVE', tenantId: who.h2.tenant, roleId: (await prisma.role.findFirstOrThrow({ where: { name: who.h2.role } })).id, clerkUserId: who.h2.clerkId } });
    await prisma.user.create({ data: { id: who.s1.user, email: who.s1.email, name: 's1', platformRole: 'SUPPLIER', status: 'ACTIVE', tenantId: who.s1.tenant, roleId: (await prisma.role.findFirstOrThrow({ where: { name: who.s1.role } })).id, supplierId, clerkUserId: who.s1.clerkId } });
    await prisma.hotel.create({ data: { commercialReg: 'CR-INT', id: hotelId.h1, tenantId: who.h1.tenant, name: `Hotel H1 ${run}`, taxId: `IT-HOTEL-h1-${run.slice(0, 16)}`, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE' } });
    await prisma.hotel.create({ data: { commercialReg: 'CR-INT', id: hotelId.h2, tenantId: who.h2.tenant, name: `Hotel H2 ${run}`, taxId: `IT-HOTEL-h2-${run.slice(0, 16)}`, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE' } });
    await prisma.department.create({ data: { id: departmentId, tenantId: who.h1.tenant, name: 'Housekeeping', code: 'HK' } });
    await prisma.product.create({ data: { id: productId.a, sku: `IT-EXP-A-${run.slice(0, 8)}`, name: 'Bath towel', category: 'CONSUMABLES', supplierId, tenantId: who.s1.tenant, status: 'ACTIVE', source: 'MANUAL', unitOfMeasure: 'piece', unitPrice: '50.00' } });
    await prisma.product.create({ data: { id: productId.b, sku: `IT-EXP-B-${run.slice(0, 8)}`, name: 'Hand towel', category: 'CONSUMABLES', supplierId, tenantId: who.s1.tenant, status: 'ACTIVE', source: 'MANUAL', unitOfMeasure: 'piece', unitPrice: '33.33' } });

    // Order A: approved, two lines, VAT 14.00 on a 100.00 net, with an ETA invoice.
    const a = await prisma.order.create({ data: {
      orderNumber: orderNumber('A'), status: 'APPROVED', currency: 'EGP', hotelId: hotelId.h1, supplierId, requesterId: who.h1.user, tenantId: who.h1.tenant,
      subtotal: '100.00', vatAmount: '14.00', total: '114.00', shippingCost: '0.00', costCenter: 'CC-ROOMS-01', departmentId, createdAt: new Date('2026-11-10T09:00:00.000Z'),
    } });
    await prisma.orderItem.create({ data: { orderId: a.id, productId: productId.a, quantity: 1, unitPrice: '66.67', total: '66.67' } });
    await prisma.orderItem.create({ data: { orderId: a.id, productId: productId.b, quantity: 1, unitPrice: '33.33', total: '33.33' } });
    await prisma.invoice.create({ data: { invoiceNumber: `IT-INV-${run.slice(0, 8)}`, etaUuid: `eta-${run.slice(0, 12)}`, issueDate: new Date('2026-11-11T09:00:00.000Z'), orderId: a.id, hotelId: hotelId.h1, supplierId, tenantId: who.h1.tenant } });

    // Order B: delivered, one line, no invoice.
    const b = await prisma.order.create({ data: {
      orderNumber: orderNumber('B'), status: 'DELIVERED', currency: 'EGP', hotelId: hotelId.h1, supplierId, requesterId: who.h1.user, tenantId: who.h1.tenant,
      subtotal: '50.00', vatAmount: '7.00', total: '57.00', createdAt: new Date('2026-11-20T09:00:00.000Z'),
    } });
    await prisma.orderItem.create({ data: { orderId: b.id, productId: productId.a, quantity: 1, unitPrice: '50.00', total: '50.00' } });

    // Order C: cancelled, must never appear.
    const c = await prisma.order.create({ data: {
      orderNumber: orderNumber('C'), status: 'CANCELLED', currency: 'EGP', hotelId: hotelId.h1, supplierId, requesterId: who.h1.user, tenantId: who.h1.tenant,
      subtotal: '999.00', vatAmount: '139.86', total: '1138.86', createdAt: new Date('2026-11-15T09:00:00.000Z'),
    } });
    await prisma.orderItem.create({ data: { orderId: c.id, productId: productId.a, quantity: 1, unitPrice: '999.00', total: '999.00' } });

    // Order D: another tenant, approved, must not appear in H1's file.
    const d = await prisma.order.create({ data: {
      orderNumber: orderNumber('D'), status: 'APPROVED', currency: 'EGP', hotelId: hotelId.h2, supplierId, requesterId: who.h2.user, tenantId: who.h2.tenant,
      subtotal: '5000.00', vatAmount: '700.00', total: '5700.00', createdAt: new Date('2026-11-12T09:00:00.000Z'),
    } });
    await prisma.orderItem.create({ data: { orderId: d.id, productId: productId.a, quantity: 1, unitPrice: '5000.00', total: '5000.00' } });
  }, 60_000);

  afterAll(async () => { await prisma.$disconnect(); }, 30_000);

  it('downloads a CSV for the hotel with one row per line, approved statuses only, this tenant only', async () => {
    const res = await download(who.h1, `${range}&format=csv`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="hotelsvendors-orders-2026-11-01-to-2026-11-30.csv"');
    const text = (await res.text()).replace(/^\uFEFF/, '');
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
    expect(parsed.errors).toEqual([]);
    expect(parsed.data[0]).toEqual([...ERP_EXPORT_COLUMNS]);
    const rows = parsed.data.slice(1);
    expect(rows).toHaveLength(3);
    const at = (row: string[], column: string) => row[ERP_EXPORT_COLUMNS.indexOf(column as never)];
    expect(rows.map((r) => at(r, 'Order reference'))).toEqual([orderNumber('A'), orderNumber('A'), orderNumber('B')]);
    expect(rows.some((r) => at(r, 'Order reference') === orderNumber('C'))).toBe(false);
    expect(rows.some((r) => at(r, 'Order reference') === orderNumber('D'))).toBe(false);
    expect(at(rows[0], 'Supplier')).toBe(`Supplier S1 ${run}`);
    expect(at(rows[0], 'Department')).toBe('Housekeeping');
    expect(at(rows[0], 'Department code')).toBe('HK');
    expect(at(rows[0], 'Cost code')).toBe('CC-ROOMS-01');
    expect(at(rows[0], 'Order date')).toBe('2026-11-10');
    expect(at(rows[0], 'Order net')).toBe('100');
    expect(at(rows[0], 'Order VAT')).toBe('14');
    expect(at(rows[0], 'Order total')).toBe('114');
    expect(at(rows[0], 'ETA invoice UUID')).toBe(`eta-${run.slice(0, 12)}`);
    expect(at(rows[2], 'ETA invoice UUID')).toBe('');
    const lineVat = rows.slice(0, 2).map((r) => Math.round(Number(at(r, 'Line VAT')) * 100));
    expect(lineVat.reduce((s, v) => s + v, 0)).toBe(1400);
  }, 30_000);

  it('downloads an XLSX that opens as a workbook with the same rows and numeric money cells', async () => {
    const res = await download(who.h1, `${range}&format=xlsx`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('spreadsheetml.sheet');
    expect(res.headers.get('content-disposition')).toContain('.xlsx');
    const buffer = Buffer.from(await res.arrayBuffer());
    expect(buffer.byteLength).toBeGreaterThan(1000);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.getWorksheet('Approved orders');
    expect(sheet).toBeDefined();
    if (!sheet) throw new Error('sheet missing');
    expect(sheet.rowCount).toBe(4);
    const header = sheet.getRow(1).values as Array<string | undefined>;
    expect(header.slice(1)).toEqual([...ERP_EXPORT_COLUMNS]);
    const column = (name: string) => header.indexOf(name);
    const first = sheet.getRow(2);
    expect(first.getCell(column('Order reference')).value).toBe(orderNumber('A'));
    expect(first.getCell(column('Order net')).value).toBe(100);
    expect(first.getCell(column('Line VAT')).value).toBeCloseTo(9.33, 2);
    expect(sheet.getColumn(column('Order total')).numFmt).toBe('#,##0.00');
  }, 30_000);

  it('keeps each hotel tenant to its own orders', async () => {
    const h2 = await download(who.h2, `${range}&format=csv`);
    expect(h2.status).toBe(200);
    const rows = Papa.parse<string[]>((await h2.text()).replace(/^\uFEFF/, ''), { skipEmptyLines: true }).data.slice(1);
    expect(rows).toHaveLength(1);
    expect(rows[0][ERP_EXPORT_COLUMNS.indexOf('Order reference' as never)]).toBe(orderNumber('D'));
  }, 30_000);

  it('refuses a supplier identity and an invalid date range', async () => {
    const supplier = await download(who.s1, `${range}&format=csv`);
    expect(supplier.status).toBe(403);
    expect((await supplier.json()).error).toBe('ORDER_EXPORT_HOTEL_ONLY');
    const bad = await download(who.h1, 'from=2026-11-30&to=2026-11-01&format=csv');
    expect(bad.status).toBe(400);
    expect((await bad.json()).error).toBe('INVALID_DATE_RANGE');
  }, 30_000);

  it('writes an audit row for every download', async () => {
    const rows = await prisma.auditLog.findMany({
      where: { tenantId: who.h1.tenant, entityName: 'ORDER', actionType: 'EXPORT', entityId: { startsWith: `${who.h1.tenant}:2026-11-01` } },
    });
    expect(rows.length).toBeGreaterThanOrEqual(2);
    const payloads = rows.map((row) => JSON.stringify(row.changes));
    expect(payloads.some((payload) => payload.includes('"format":"csv"'))).toBe(true);
    expect(payloads.some((payload) => payload.includes('"format":"xlsx"'))).toBe(true);
    expect(payloads.every((payload) => payload.includes('"lines":'))).toBe(true);
  }, 30_000);
});
