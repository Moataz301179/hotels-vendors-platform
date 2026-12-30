import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

// Disposable-database acceptance for the existing RFQ cycle on main:
//   buyer POST /api/v2/rfq -> operator POST /api/v2/rfq/match -> supplier GET /api/v2/rfq and
//   POST /api/v2/quotes -> buyer POST /api/v2/quotes/accept, plus the supplier dashboard count.
// Real route handlers, real lib/v2-auth.ts, real lib/auth/*, real Prisma. Only the Clerk identity
// provider is mocked. Scope: schema-only database (prisma db push). It says NOTHING about
// migrations, database triggers (append-only audit trigger behaviour) or production data.
// Supplier dashboard counts reflect executable actions for the signed-in staff member.
if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
  throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
}
const integrationDatabaseUrl = process.env.DATABASE_URL;
if (!integrationDatabaseUrl) {
  throw new Error('Refusing to run database integration tests without DATABASE_URL.');
}
assertIntegrationTarget(integrationDatabaseUrl);
// Fixtures include append-only AuditLog rows, so this may only run against a loopback throwaway database.
if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(new URL(integrationDatabaseUrl).hostname)) {
  throw new Error('Refusing to run the RFQ cycle integration spec against a non-loopback database.');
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
import { GET as rfqGet, POST as rfqPost } from '@/app/api/v2/rfq/route';
import { POST as matchPost } from '@/app/api/v2/rfq/match/route';
import { GET as quotesGet, POST as quotesPost } from '@/app/api/v2/quotes/route';
import { POST as acceptPost } from '@/app/api/v2/quotes/accept/route';
import { GET as actionQueue } from '@/app/api/v2/action-queue/route';
import { GET as dashboardGet } from '@/app/api/v2/dashboard/route';
// The frontend's actual derivation, fed with real API payloads (no duplicate implementation of its rules).
import { rfqView } from '@/components/v2/supplier-console';

const run = randomUUID().replaceAll('-', '');
const short = run.slice(0, 12);
const tag = (name: string) => `it-rfq-${name}-${run}`;
const url = (path: string) => `https://it.test${path}`;

type Who = { key: string; clerkId: string; email: string; tenant: string; user: string; role: string };
const mk = (key: string, tenantKey = key): Who => ({
  key, clerkId: tag(`clerk-${key}`), email: `${key}-${run}@it-rfq.test`, tenant: tag(`tenant-${tenantKey}`), user: tag(`user-${key}`), role: tag(`role-${key}`),
});
const who = {
  admin: mk('admin'),          // platform operator (ADMIN, PLATFORM tenant)
  h1: mk('h1'),                // buyer hotel, tenant VERIFIED, active Hotel
  h2: mk('h2'),                // second hotel tenant (tenant boundary)
  h3: mk('h3'),                // hotel whose TENANT is not VERIFIED (financial gate)
  s1: mk('s1'),                // supplier, everything verified, product + resolved evidence
  s1b: mk('s1b', 's1'),        // second user of S1's tenant with NO quote:submit permission
  s2: mk('s2'),                // second verified supplier, product + resolved evidence
  s3: mk('s3'),                // supplier tenant VERIFIED, Supplier.isVerified false
  s4: mk('s4'),                // Supplier.isVerified true but TENANT PENDING
};
const supplierId = { s1: tag('sup-s1'), s2: tag('sup-s2'), s3: tag('sup-s3'), s4: tag('sup-s4') };
const productId = { s1: tag('prod-s1'), s2: tag('prod-s2'), s3: tag('prod-s3') };
const productKey = (k: 's1' | 's2' | 's3') => `https://it.test/evidence/${k}/${run}`;

const as = (p: Who) => { clerk.userId = p.clerkId; clerk.email = p.email; };
const json = async (res: Response) => ({ status: res.status, body: await res.json().catch(() => null) as any });

let keySeq = 0;
const idemKey = () => `it-rfq-key-${short}-${++keySeq}-${randomUUID().slice(0, 8)}`;
const createRfq = async (buyer: Who, extra: Record<string, unknown> = {}, key = idemKey()) => {
  as(buyer);
  const res = await rfqPost(new Request(url('/api/v2/rfq'), {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-idempotency-key': key },
    body: JSON.stringify({ itemName: `Cycle item ${short}`, unitOfMeasure: 'box', quantity: 10, responseWindowHours: 24, ...extra }),
  }));
  return { ...(await json(res)), key };
};
const matchRfq = async (rfqId: string, hotelTenant: string, products: string[], operator: Who = who.admin) => {
  as(operator);
  return json(await matchPost(new Request(url('/api/v2/rfq/match'), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rfqId, tenantId: hotelTenant, productIds: products }),
  })));
};
const quote = async (supplier: Who, rfqId: string, extra: Record<string, unknown> = {}) => {
  as(supplier);
  return json(await quotesPost(new Request(url('/api/v2/quotes'), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rfqId, unitPrice: 100, quantity: 10, deliveryFee: 20, taxAmount: 10, ...extra }),
  })));
};
const accept = async (buyer: Who, quoteId: string, exceptionReason?: string) => {
  as(buyer);
  return json(await acceptPost(new Request(url('/api/v2/quotes/accept'), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(exceptionReason === undefined ? { quoteId } : { quoteId, exceptionReason }),
  })));
};
const listRfqs = async (p: Who) => { as(p); return json(await rfqGet()); };
const listQuotes = async (p: Who) => { as(p); return json(await quotesGet()); };
const openRfqMetric = async (p: Who) => { as(p); const r = await json(await dashboardGet()); expect(r.status).toBe(200); return r.body.metrics.rfqs as number; };
const orderMetric = async (p: Who) => { as(p); const r = await json(await dashboardGet()); expect(r.status).toBe(200); return r.body.metrics.orders as number; };

/** A fresh sealed RFQ matched to the given suppliers, so no case depends on another case's respondedAt or status. */
const freshMatchedRfq = async (suppliers: ('s1' | 's2')[] = ['s1', 's2'], extra: Record<string, unknown> = {}) => {
  const created = await createRfq(who.h1, extra);
  expect(created.status).toBe(201);
  const rfqId = created.body.rfq.id as string;
  const matched = await matchRfq(rfqId, who.h1.tenant, suppliers.map((s) => productId[s]));
  expect(matched.status).toBe(200);
  return rfqId;
};
const pastDeadline = (rfqId: string) => prisma.rfqRequest.update({ where: { id: rfqId }, data: { responseDeadline: new Date(Date.now() - 60_000) } });

describe.sequential('existing RFQ cycle against the disposable database (schema-only; fresh RFQ per case)', () => {
  beforeAll(async () => {
    const tenants: [Who, string, 'HOTEL_GROUP' | 'SUPPLIER' | 'PLATFORM', 'VERIFIED' | 'PENDING'][] = [
      [who.admin, 'Platform', 'PLATFORM', 'VERIFIED'],
      [who.h1, 'Hotel H1', 'HOTEL_GROUP', 'VERIFIED'],
      [who.h2, 'Hotel H2', 'HOTEL_GROUP', 'VERIFIED'],
      [who.h3, 'Hotel H3', 'HOTEL_GROUP', 'PENDING'],
      [who.s1, 'Supplier S1', 'SUPPLIER', 'VERIFIED'],
      [who.s2, 'Supplier S2', 'SUPPLIER', 'VERIFIED'],
      [who.s3, 'Supplier S3', 'SUPPLIER', 'VERIFIED'],
      [who.s4, 'Supplier S4', 'SUPPLIER', 'PENDING'],
    ];
    for (const [w, name, type, verification] of tenants) {
      await prisma.tenant.create({ data: { id: w.tenant, name: `${name} ${run}`, slug: w.tenant, type, status: 'ACTIVE', taxId: `IT-TAX-${w.key}-${run.slice(0, 16)}`, verificationStatus: verification } });
    }
    const perms = {
      create: await prisma.permission.upsert({ where: { code: 'order:create' }, update: {}, create: { code: 'order:create', name: 'order:create' } }),
      read: await prisma.permission.upsert({ where: { code: 'order:read' }, update: {}, create: { code: 'order:read', name: 'order:read' } }),
      quote: await prisma.permission.upsert({ where: { code: 'quote:submit' }, update: {}, create: { code: 'quote:submit', name: 'quote:submit' } }),
    };
    const grant = { hotel: [perms.create, perms.read], supplier: [perms.read, perms.quote], none: [perms.read], admin: [] as typeof perms.create[] };
    const users: [Who, 'HOTEL' | 'SUPPLIER' | 'ADMIN', keyof typeof grant, string | null][] = [
      [who.admin, 'ADMIN', 'admin', null],
      [who.h1, 'HOTEL', 'hotel', null], [who.h2, 'HOTEL', 'hotel', null], [who.h3, 'HOTEL', 'hotel', null],
      [who.s1, 'SUPPLIER', 'supplier', supplierId.s1], [who.s1b, 'SUPPLIER', 'none', supplierId.s1],
      [who.s2, 'SUPPLIER', 'supplier', supplierId.s2], [who.s3, 'SUPPLIER', 'supplier', supplierId.s3], [who.s4, 'SUPPLIER', 'supplier', supplierId.s4],
    ];
    const supplierRows: [keyof typeof supplierId, Who, boolean][] = [['s1', who.s1, true], ['s2', who.s2, true], ['s3', who.s3, false], ['s4', who.s4, true]];
    for (const [k, w, verified] of supplierRows) {
      await prisma.supplier.create({ data: { commercialReg: 'CR-INT', id: supplierId[k], name: `Supplier ${k} ${run}`, taxId: `IT-SUP-${k}-${run.slice(0, 16)}`, city: 'Cairo', governorate: 'Cairo', email: w.email, status: 'ACTIVE', isVerified: verified, tenantId: w.tenant } });
    }
    for (const [w, platformRole, g, sup] of users) {
      const role = await prisma.role.create({ data: { name: w.role, tenantId: w.tenant } });
      for (const p of grant[g]) await prisma.rolePermission.create({ data: { roleId: role.id, permissionId: p.id } });
      await prisma.user.create({ data: { id: w.user, email: w.email, name: w.key, platformRole, status: 'ACTIVE', tenantId: w.tenant, roleId: role.id, supplierId: sup, clerkUserId: w.clerkId } });
    }
    for (const h of [who.h1, who.h2, who.h3]) {
      await prisma.hotel.create({ data: { commercialReg: 'CR-INT', tenantId: h.tenant, name: `Hotel ${h.key} ${run}`, taxId: `IT-HOTEL-${h.key}-${run.slice(0, 16)}`, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE' } });
    }
    for (const k of ['s1', 's2', 's3'] as const) {
      const w = who[k];
      await prisma.product.create({ data: { id: productId[k], sku: `IT-SKU-${k}-${short}`, name: `Cycle product ${k} ${short}`, category: 'CONSUMABLES', supplierId: supplierId[k], tenantId: w.tenant, status: 'ACTIVE', source: 'MANUAL', sourceKey: productKey(k) } });
      await prisma.evidenceRecord.create({ data: { tenantId: w.tenant, entityId: productId[k], entityName: 'PRODUCT', sourceUrl: productKey(k), status: 'RESOLVED' } });
    }
  }, 60_000);

  afterAll(async () => {
    // The database is disposable. AuditLog is append-only, so fixtures are not deleted.
    await prisma.$disconnect();
  }, 30_000);

  describe('buyer creates a sealed RFQ', () => {
    it('creates with supplierId null, queued for matching, and replays the same idempotency key', async () => {
      const first = await createRfq(who.h1);
      expect(first.status).toBe(201);
      expect(first.body.rfq.supplierId).toBeNull();
      expect(first.body.rfq.matchingStatus).toBe('QUEUED');
      expect(first.body.rfq.status).toBe('PENDING');
      const hours = (new Date(first.body.rfq.responseDeadline).getTime() - Date.now()) / 3_600_000;
      expect(hours).toBeGreaterThan(23);
      expect(hours).toBeLessThanOrEqual(24.1);
      const replay = await createRfq(who.h1, {}, first.key);
      expect(replay.status).toBe(200);
      expect(replay.body.idempotent).toBe(true);
      expect(replay.body.rfq.id).toBe(first.body.rfq.id);
      expect(await prisma.rfqRequest.count({ where: { tenantId: who.h1.tenant, idempotencyKey: first.key } })).toBe(1);
    });

    it('requires an idempotency key, and the tenant verification gate (not just Hotel row) for creating', async () => {
      as(who.h1);
      const noKey = await json(await rfqPost(new Request(url('/api/v2/rfq'), { method: 'POST', body: JSON.stringify({ itemName: 'x item', unitOfMeasure: 'box', quantity: 1 }) })));
      expect(noKey.status).toBe(400);
      expect(noKey.body.error).toBe('RFQ_IDEMPOTENCY_KEY_REQUIRED');
      const gated = await createRfq(who.h3);
      expect(gated.status).toBe(403);
      expect(gated.body.error).toBe('TAX_ID_VERIFICATION_REQUIRED');
    });

    it('does not show one hotel tenant RFQ to another hotel tenant', async () => {
      const created = await createRfq(who.h1);
      const h2 = await listRfqs(who.h2);
      expect(h2.status).toBe(200);
      expect(h2.body.rfqs.map((r: any) => r.id)).not.toContain(created.body.rfq.id);
      const h1 = await listRfqs(who.h1);
      expect(h1.body.rfqs.map((r: any) => r.id)).toContain(created.body.rfq.id);
    });
  });

  describe('operator matching', () => {
    it('refuses a hotel user, an unverified supplier product, and creates grants only for verified suppliers', async () => {
      const created = await createRfq(who.h1);
      const rfqId = created.body.rfq.id as string;
      const asHotel = await matchRfq(rfqId, who.h1.tenant, [productId.s1], who.h1);
      expect(asHotel.status).toBe(403);
      expect(asHotel.body.error).toBe('ADMIN_REQUIRED');
      const unverified = await matchRfq(rfqId, who.h1.tenant, [productId.s3]);
      expect(unverified.status).toBe(409);
      expect(unverified.body.error).toBe('VERIFIED_ACTIVE_PRODUCT_REQUIRED');
      expect(await prisma.rfqSupplierAccess.count({ where: { rfqId } })).toBe(0);

      const ok = await matchRfq(rfqId, who.h1.tenant, [productId.s1, productId.s2]);
      expect(ok.status).toBe(200);
      expect(ok.body.assignedVendorCount).toBe(2);
      const grants = await prisma.rfqSupplierAccess.findMany({ where: { rfqId } });
      expect(grants.map((g) => g.supplierId).sort()).toEqual([supplierId.s1, supplierId.s2].sort());
      expect(grants.every((g) => g.hotelTenantId === who.h1.tenant && g.revokedAt === null && g.respondedAt === null)).toBe(true);
      const rfq = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } });
      expect(rfq.matchingStatus).toBe('MATCHED');
      expect(rfq.supplierId).toBeNull();

      const again = await matchRfq(rfqId, who.h1.tenant, [productId.s1]);
      expect(again.status).toBe(200);
      expect(again.body.alreadyAssigned).toBe(true);
    });

    it('does not match an RFQ through the wrong hotel tenant id', async () => {
      const created = await createRfq(who.h1);
      const wrong = await matchRfq(created.body.rfq.id, who.h2.tenant, [productId.s1]);
      expect(wrong.status).toBe(404);
      expect(wrong.body.error).toBe('RFQ_NOT_AVAILABLE_FOR_MATCHING');
    });
  });

  describe('supplier visibility and count', () => {
    it('shows an RFQ only to granted suppliers and counts it through grants (dashboard fix on the real DB)', async () => {
      const s1Before = await openRfqMetric(who.s1);
      const s3Before = await openRfqMetric(who.s3);
      const rfqId = await freshMatchedRfq(['s1']);
      expect((await listRfqs(who.s1)).body.rfqs.map((r: any) => r.id)).toContain(rfqId);
      expect((await listRfqs(who.s2)).body.rfqs.map((r: any) => r.id)).not.toContain(rfqId);
      expect((await listRfqs(who.s3)).body.rfqs.map((r: any) => r.id)).not.toContain(rfqId);
      expect(await openRfqMetric(who.s1)).toBe(s1Before + 1);
      expect(await openRfqMetric(who.s3)).toBe(s3Before);
      as(who.s1b);
      const restricted = await (await dashboardGet()).json();
      expect(restricted.supplier.rfqBlock).toContain('permissions');
      expect(restricted.supplier.items).toEqual([]);
      as(who.s1);
      const focused = await json(await rfqGet(new Request(url('/api/v2/rfq?rfq=' + rfqId))));
      expect(focused.body.rfqs).toHaveLength(1);
      expect(focused.body.rfqs[0].product.id).toBe(productId.s1);
      expect((await quote(who.s1, rfqId)).status).toBe(201);
      expect(await openRfqMetric(who.s1)).toBe(s1Before);
      // Revoking the grant removes it from the count and the list.
      await prisma.rfqSupplierAccess.updateMany({ where: { rfqId, supplierId: supplierId.s1 }, data: { revokedAt: new Date() } });
      expect(await openRfqMetric(who.s1)).toBe(s1Before);
      expect((await listRfqs(who.s1)).body.rfqs.map((r: any) => r.id)).not.toContain(rfqId);
    });

    it('opens the same matched workflow for each business type and drops revoked, expired and misbound grants', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      as(who.s1);
      for (const type of ['FACTORY', 'RETAILER', 'WHOLESALER'] as const) {
        await prisma.supplier.update({where:{id:supplierId.s1},data:{type}});
        const dashboard = await (await dashboardGet()).json();
        const queue = await (await actionQueue()).json();
        expect(queue.items).toEqual(dashboard.supplier.items);
        expect(dashboard.metrics.rfqs).toBe(queue.items.filter((item: {kind:string}) => item.kind === 'rfq').length);
        expect(queue.items).toContainEqual(expect.objectContaining({id:rfqId,href:'/suppliers?rfq='+rfqId+'#vendor-rfq-title'}));
      }
      const where = {rfqId,supplierId:supplierId.s1};
      const visible = async () => (await (await actionQueue()).json()).items.some((item:{id:string})=>item.id === rfqId);
      await prisma.rfqSupplierAccess.updateMany({where,data:{hotelTenantId:who.h2.tenant}});
      expect(await visible()).toBe(false);
      await prisma.rfqSupplierAccess.updateMany({where,data:{hotelTenantId:who.h1.tenant,revokedAt:new Date()}});
      expect(await visible()).toBe(false);
      await prisma.rfqSupplierAccess.updateMany({where,data:{revokedAt:null}});
      await pastDeadline(rfqId);
      expect(await visible()).toBe(false);
      for (const actor of [who.s3, who.s4]) {
        as(actor);
        expect((await (await dashboardGet()).json()).supplier.commercialBlock).toContain('verified');
      }
    });

    it('does not show the supplier RFQ list the buyer identity or other bidders through the list payload', async () => {
      const rfqId = await freshMatchedRfq(['s1', 's2']);
      const body = JSON.stringify((await listRfqs(who.s1)).body);
      expect(body).not.toContain(supplierId.s2);
      expect(body).not.toContain(who.s2.tenant);
      expect(await prisma.rfqRequest.count({ where: { id: rfqId, supplierId: null } })).toBe(1);
    });
  });

  describe('supplier response gates (one fresh RFQ per case)', () => {
    it('rejects a wrong quantity', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      const res = await quote(who.s1, rfqId, { quantity: 9 });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('QUOTE_QUANTITY_MISMATCH');
      expect((await prisma.rfqSupplierAccess.findFirstOrThrow({ where: { rfqId } })).respondedAt).toBeNull();
    });

    it('rejects a supplier user without quote:submit, an unverified supplier, and a supplier whose tenant is not VERIFIED', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      const noPerm = await quote(who.s1b, rfqId);
      expect(noPerm.status).toBe(403);
      expect(noPerm.body.error).toBe('QUOTE_SUBMIT_PERMISSION_REQUIRED');
      const unverifiedSupplier = await quote(who.s3, rfqId);
      expect(unverifiedSupplier.status).toBe(403);
      expect(unverifiedSupplier.body.error).toBe('SUPPLIER_TAX_ID_VERIFICATION_REQUIRED');
      const unverifiedTenant = await quote(who.s4, rfqId);
      expect(unverifiedTenant.status).toBe(403);
      expect(unverifiedTenant.body.error).toBe('TAX_ID_VERIFICATION_REQUIRED');
      expect(await prisma.procurementQuote.count({ where: { rfqId } })).toBe(0);
    });

    it('quote history is refused (403) for an unverified supplier while the RFQ list still loads', async () => {
      const quotes = await listQuotes(who.s3);
      expect(quotes.status).toBe(403);
      expect(String(quotes.body.error)).toContain('Supplier verification is required');
      const rfqs = await listRfqs(who.s3);
      expect(rfqs.status).toBe(200);
    });

    it('does not let an unassigned supplier respond', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      const res = await quote(who.s2, rfqId);
      expect(res.status).toBe(404);
      expect(await prisma.procurementQuote.count({ where: { rfqId, supplierId: supplierId.s2 } })).toBe(0);
    });

    it('rejects a response after the window closed', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      await pastDeadline(rfqId);
      const res = await quote(who.s1, rfqId);
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('RFQ_RESPONSE_WINDOW_CLOSED');
    });

    it('accepts a valid response once: RFQ QUOTED, grant claimed, repeat refused, second supplier can still respond', async () => {
      const rfqId = await freshMatchedRfq(['s1', 's2']);
      const first = await quote(who.s1, rfqId);
      expect(first.status).toBe(201);
      expect(first.body.quote.status).toBe('SUBMITTED');
      expect((await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).status).toBe('QUOTED');
      expect((await prisma.rfqSupplierAccess.findFirstOrThrow({ where: { rfqId, supplierId: supplierId.s1 } })).respondedAt).not.toBeNull();
      expect((await prisma.rfqSupplierAccess.findFirstOrThrow({ where: { rfqId, supplierId: supplierId.s2 } })).respondedAt).toBeNull();
      const repeat = await quote(who.s1, rfqId);
      expect(repeat.status).toBe(409);
      expect(await prisma.procurementQuote.count({ where: { rfqId, supplierId: supplierId.s1 } })).toBe(1);
      const second = await quote(who.s2, rfqId, { unitPrice: 90 });
      expect(second.status).toBe(201);
      // Each supplier sees only its own quote.
      const mine = await listQuotes(who.s1);
      expect(mine.status).toBe(200);
      const forRfq = mine.body.quotes.filter((q: any) => q.rfqId === rfqId);
      expect(forRfq).toHaveLength(1);
      expect(forRfq[0].supplierId).toBe(supplierId.s1);
      expect(forRfq[0].status).toBe('SUBMITTED');
    });

    it('rejects a response when the product evidence is no longer RESOLVED, restoring it afterwards', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      await prisma.evidenceRecord.updateMany({ where: { entityId: productId.s1, entityName: 'PRODUCT' }, data: { status: 'PENDING' } });
      try {
        const res = await quote(who.s1, rfqId);
        expect(res.status).toBe(409);
        expect(res.body.error).toBe('RESOLVED_PRODUCT_EVIDENCE_REQUIRED');
      } finally {
        await prisma.evidenceRecord.updateMany({ where: { entityId: productId.s1, entityName: 'PRODUCT' }, data: { status: 'RESOLVED' } });
      }
    });
  });

  describe('buyer acceptance and supplier outcome evidence (one fresh RFQ per case)', () => {
    const twoQuotes = async () => {
      const rfqId = await freshMatchedRfq(['s1', 's2']);
      const q1 = await quote(who.s1, rfqId);
      const q2 = await quote(who.s2, rfqId, { unitPrice: 90 });
      expect(q1.status).toBe(201);
      expect(q2.status).toBe(201);
      return { rfqId, q1: q1.body.quote.id as string, q2: q2.body.quote.id as string };
    };

    it('refuses acceptance inside the response window unless a procurement exception reason is given', async () => {
      const { rfqId, q1 } = await twoQuotes();
      const open = await accept(who.h1, q1);
      expect(open.status).toBe(409);
      expect(open.body.error).toBe('RFQ_RESPONSE_WINDOW_OPEN');
      const tooShort = await accept(who.h1, q1, 'short');
      expect(tooShort.status).toBe(400);
      expect((await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).status).toBe('QUOTED');
    });

    it('does not let another hotel tenant accept, or a tenant with an unverified financial gate', async () => {
      const { rfqId, q1 } = await twoQuotes();
      const other = await accept(who.h2, q1, 'Other tenant must not select this quote');
      expect(other.status).toBe(404);
      const gated = await accept(who.h3, q1, 'Unverified tenant must not select this quote');
      expect(gated.status).toBe(403);
      expect(gated.body.error).toBe('TAX_ID_VERIFICATION_REQUIRED');
      expect((await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).status).toBe('QUOTED');
    });

    it('early selection on a multi-supplier request is refused even with an exception reason; a single-supplier request may be selected early', async () => {
      const ordersBefore = await orderMetric(who.s1);
      const openBefore = await openRfqMetric(who.s1);
      const { rfqId, q1, q2 } = await twoQuotes();
      expect(await openRfqMetric(who.s1)).toBe(openBefore);
      const reason = 'Early selection recorded for the isolated acceptance run';
      const res = await accept(who.h1, q1, reason);
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('RFQ_EARLY_EXCEPTION_NOT_PERMITTED');
      const rfq = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } });
      expect(rfq.status).toBe('QUOTED');
      expect(rfq.exceptionReason).toBeNull();
      expect((await prisma.procurementQuote.findUniqueOrThrow({ where: { id: q1 } })).status).toBe('SUBMITTED');
      expect((await prisma.procurementQuote.findUniqueOrThrow({ where: { id: q2 } })).status).toBe('SUBMITTED');
      expect(await orderMetric(who.s1)).toBe(ordersBefore);

      // A request assigned to a single supplier may be selected early with a reason.
      const singleId = await freshMatchedRfq(['s1']);
      const singleQuote = await quote(who.s1, singleId);
      expect(singleQuote.status).toBe(201);
      const early = await accept(who.h1, singleQuote.body.quote.id, reason);
      expect(early.status).toBe(201);
      expect(early.body.order).toBeTruthy();
      const singleRfq = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: singleId } });
      expect(singleRfq.status).toBe('CONVERTED_TO_ORDER');
      expect(singleRfq.exceptionReason).toBe(reason);
      expect((await prisma.procurementQuote.findUniqueOrThrow({ where: { id: singleQuote.body.quote.id } })).status).toBe('ACCEPTED');
      expect(await orderMetric(who.s1)).toBe(ordersBefore);
    });

    it('after the deadline, acceptance needs no exception reason and records none', async () => {
      const { rfqId, q1 } = await twoQuotes();
      await pastDeadline(rfqId);
      const res = await accept(who.h1, q1);
      expect(res.status).toBe(201);
      const rfq = await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } });
      expect(rfq.status).toBe('CONVERTED_TO_ORDER');
      expect(rfq.exceptionReason).toBeNull();
    });

    it('refuses acceptance of a quote whose supplier is no longer verified, restoring it afterwards', async () => {
      const { rfqId, q2 } = await twoQuotes();
      await pastDeadline(rfqId);
      await prisma.supplier.update({ where: { id: supplierId.s2 }, data: { isVerified: false } });
      try {
        const res = await accept(who.h1, q2);
        expect(res.status).toBe(404);
        expect((await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).status).toBe('QUOTED');
      } finally {
        await prisma.supplier.update({ where: { id: supplierId.s2 }, data: { isVerified: true } });
      }
    });

    it('refuses acceptance of an expired quote', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      const q = await quote(who.s1, rfqId, { validUntil: new Date(Date.now() + 120_000).toISOString() });
      expect(q.status).toBe(201);
      await pastDeadline(rfqId);
      await prisma.procurementQuote.update({ where: { id: q.body.quote.id }, data: { validUntil: new Date(Date.now() - 1000) } });
      const res = await accept(who.h1, q.body.quote.id);
      expect(res.status).toBe(409);
      expect((await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).status).toBe('QUOTED');
    });

    it('buyer GET /quotes returns the RFQ responseDeadline stored in the database (route select, not only the mapper)', async () => {
      const { rfqId, q1 } = await twoQuotes();
      const stored = (await prisma.rfqRequest.findUniqueOrThrow({ where: { id: rfqId } })).responseDeadline;
      expect(stored).not.toBeNull();
      const res = await listQuotes(who.h1);
      expect(res.status).toBe(200);
      const item = res.body.quotes.find((entry: any) => entry.id === q1);
      expect(item).toBeTruthy();
      expect(item.rfq.responseDeadline).not.toBeNull();
      expect(new Date(item.rfq.responseDeadline).getTime()).toBe(stored!.getTime());
      await pastDeadline(rfqId);
      const after = (await listQuotes(who.h1)).body.quotes.find((entry: any) => entry.id === q1);
      expect(new Date(after.rfq.responseDeadline).getTime()).toBeLessThanOrEqual(Date.now());
    });

    it('buyer comparison payload does not expose supplier identity', async () => {
      const { q1 } = await twoQuotes();
      const res = await listQuotes(who.h1);
      expect(res.status).toBe(200);
      const body = JSON.stringify(res.body);
      expect(body).not.toContain(supplierId.s1);
      expect(body).not.toContain(supplierId.s2);
      expect(body).not.toContain(who.s1.tenant);
      expect(q1).toBeTruthy();
    });
  });
  describe('supplier-facing status derived by the real frontend helper from real API payloads', () => {
    const viewFor = async (supplier: Who, rfqId: string) => {
      const rfqs = (await listRfqs(supplier)).body.rfqs as any[];
      const quotes = (await listQuotes(supplier)).body.quotes as any[];
      const rfq = rfqs.find((r) => r.id === rfqId);
      expect(rfq).toBeTruthy();
      return rfqView(rfq, quotes);
    };

    it('walks one RFQ through awaiting, submitted, awarded, and closed-for-the-other-supplier', async () => {
      const rfqId = await freshMatchedRfq(['s1', 's2']);
      const awaiting = await viewFor(who.s1, rfqId);
      expect(awaiting.label).toBe('Awaiting your response');
      expect(awaiting.canRespond).toBe(true);

      const q1 = await quote(who.s1, rfqId);
      const q2 = await quote(who.s2, rfqId, { unitPrice: 90 });
      expect(q1.status).toBe(201);
      expect(q2.status).toBe(201);
      expect((await viewFor(who.s1, rfqId)).label).toBe('Response submitted');
      expect((await viewFor(who.s2, rfqId)).label).toBe('Response submitted');

      await pastDeadline(rfqId);
      const res = await accept(who.h1, q1.body.quote.id);
      expect(res.status).toBe(201);
      const winner = await viewFor(who.s1, rfqId);
      expect(winner.label).toContain('Awarded to you');
      expect(winner.canRespond).toBe(false);
      const other = await viewFor(who.s2, rfqId);
      expect(other.label).toBe('Closed');
      expect(other.label).not.toMatch(/award|lost|declin|reject|not selected/i);
      expect(other.canRespond).toBe(false);
    });

    it('does not infer a response when the quote list is unavailable, and shows a closed window', async () => {
      const rfqId = await freshMatchedRfq(['s1']);
      const rfqs = (await listRfqs(who.s1)).body.rfqs as any[];
      const rfq = rfqs.find((r) => r.id === rfqId);
      expect(rfqView(rfq, null).label).toBe('Response status unavailable');
      await pastDeadline(rfqId);
      const closed = (await listRfqs(who.s1)).body.rfqs.find((r: any) => r.id === rfqId);
      expect(rfqView(closed, [] as any[]).label).toBe('Window closed');
    });
  });
});

// NOT covered here (explicitly): a buyer user with a departmentId and no matching
// ProcurementApprovalPolicy (409 APPROVAL_POLICY_REQUIRED); migrations; DB triggers;
// production data or the real demo accounts; the frontend rendering itself (only the rfqView derivation is exercised).
