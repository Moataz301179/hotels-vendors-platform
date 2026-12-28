import { afterAll, describe, expect, it, vi } from 'vitest';
import { createHash, randomUUID } from 'node:crypto';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

// Disposable-database acceptance for private supplier stock. Real route handlers, real
// lib/v2-auth.ts and real Prisma. Only the Clerk identity provider is mocked.
//
// Safety: vi.hoisted runs before any import is evaluated, so these refusals happen before the
// Prisma module is loaded and long before any connection or write. This spec writes AuditLog rows
// that the append-only trigger makes undeletable, so it only runs against a loopback database
// (the CI service container or a local throwaway), never a remote branch, even if the recovery
// environment variables that the generic helper accepts for remote targets are set.
vi.hoisted(() => {
  if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
    throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Refusing to run database integration tests without DATABASE_URL.');
  let parsed: URL;
  try { parsed = new URL(url); } catch { throw new Error('Refusing to run: DATABASE_URL is not a parseable URL.'); }
  if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(parsed.hostname)) {
    throw new Error('Refusing to run supplier stock integration spec against a non-loopback database.');
  }
  if (parsed.searchParams.has('host') || parsed.searchParams.has('hostaddr')) {
    throw new Error('Refusing to run: DATABASE_URL carries a host override.');
  }
});
assertIntegrationTarget(process.env.DATABASE_URL as string);

const clerk = vi.hoisted(() => ({
  userId: null as string | null,
  email: '',
  unsafeMetadata: {} as Record<string, unknown>,
}));
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(async () => ({ userId: clerk.userId })),
  currentUser: vi.fn(async () => (clerk.userId ? {
    firstName: 'Test',
    lastName: 'Identity',
    unsafeMetadata: clerk.unsafeMetadata,
    primaryEmailAddressId: 'primary',
    emailAddresses: [{ id: 'primary', emailAddress: clerk.email, verification: { status: 'verified' } }],
  } : null)),
}));

import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { GET as getStock, POST as postStock } from '@/app/api/v2/supplier/stock/route';
import { PATCH as patchVerification } from '@/app/api/v2/suppliers/verification/route';
import { computeEntryHash } from '@/lib/audit/tamper-proof';

const run = randomUUID().replaceAll('-', '');
let counter = 0;

type Org = { clerkId: string; email: string; tenant: string; user: string; supplier: string | null; roleId: string };
type OrgOptions = {
  tenantType?: 'SUPPLIER' | 'HOTEL_GROUP' | 'PLATFORM';
  platformRole?: 'SUPPLIER' | 'HOTEL' | 'ADMIN';
  userStatus?: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED';
  profile?: boolean;
  taxId?: string;
  pointUserAt?: string;
};

// Every test builds its own organisation(s) with unique ids, so no test depends on another.
async function makeOrg(label: string, o: OrgOptions = {}): Promise<Org> {
  const n = `${label}-${++counter}-${run}`;
  const id = `it-sstock-${n}`;
  const org: Org = { clerkId: `clerk-${id}`, email: `${n}@it-sstock.test`, tenant: `tenant-${id}`, user: `user-${id}`, supplier: null, roleId: '' };
  await prisma.tenant.create({ data: { id: org.tenant, name: `Org ${n}`, slug: org.tenant, type: o.tenantType ?? 'SUPPLIER', status: 'ACTIVE' } });
  const role = await prisma.role.create({ data: { name: `it-role-${id}`, tenantId: org.tenant } });
  org.roleId = role.id;
  if (o.profile !== false && (o.platformRole ?? 'SUPPLIER') === 'SUPPLIER') {
    org.supplier = `supplier-${id}`;
    await prisma.supplier.create({ data: { commercialReg: 'CR-INT', id: org.supplier, name: `Supplier ${n}`, taxId: o.taxId ?? `T-${n}`.slice(0, 60), city: 'Cairo', governorate: 'Cairo', email: org.email, status: 'ACTIVE', isVerified: false, tenantId: org.tenant } });
  }
  await prisma.user.create({ data: {
    id: org.user, email: org.email, name: `User ${n}`,
    platformRole: o.platformRole ?? 'SUPPLIER', status: o.userStatus ?? 'PENDING_VERIFICATION',
    tenantId: org.tenant, roleId: role.id, supplierId: o.pointUserAt ?? org.supplier, clerkUserId: org.clerkId,
  } });
  return org;
}

const as = (p: { clerkId: string; email: string }, unsafeMetadata: Record<string, unknown> = {}) => {
  clerk.userId = p.clerkId; clerk.email = p.email; clerk.unsafeMetadata = unsafeMetadata;
};
const row = (n: number) => ({ sku: `SKU-${n}-${run.slice(0, 8)}`, supplierSku: `SS-${n}-${run.slice(0, 8)}`, quantity: n, unitOfMeasure: 'box', location: 'Cairo' });
const post = (items: unknown[]) => postStock(new Request('https://it.test/api/v2/supplier/stock', { method: 'POST', body: JSON.stringify({ items, source: 'JSON' }) }));
const get = () => getStock(new Request('https://it.test/api/v2/supplier/stock'));
const verify = (body: unknown) => patchVerification(new Request('https://it.test/api/v2/suppliers/verification', { method: 'PATCH', body: JSON.stringify(body) }));
const stockCount = (where: Record<string, unknown>) => prisma.supplierStock.count({ where });

describe('private supplier stock against the disposable database (independent tests)', () => {
  afterAll(async () => {
    // The database is disposable. AuditLog is append-only, so fixtures are not deleted.
    await prisma.$disconnect();
  }, 30_000);

  it('real getActor refuses a pending supplier, while the stock route serves it', async () => {
    const a = await makeOrg('pending');
    as(a);
    expect(await getActor()).toBeNull();
    expect((await get()).status).toBe(200);
  });

  it('saves private stock as SUBMITTED with tenant scope and one audit entry per row', async () => {
    const a = await makeOrg('save');
    as(a);
    const res = await post([row(1), row(2)]);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.created).toBe(2);
    expect(body.errors).toEqual([]);
    const stored = await prisma.supplierStock.findMany({ where: { supplierId: a.supplier! } });
    expect(stored).toHaveLength(2);
    for (const s of stored) {
      expect(s.status).toBe('SUBMITTED');
      expect(s.tenantId).toBe(a.tenant);
    }
    const audits = await prisma.auditLog.findMany({ where: { entityId: { in: stored.map((s) => s.id) } } });
    expect(audits).toHaveLength(2);
    for (const x of audits) {
      expect(x.tenantId).toBe(a.tenant);
      expect(x.actorId).toBe(a.user);
      expect(JSON.stringify(x.changes)).toContain('SUPPLIER_STOCK_UPLOADED');
    }
  });

  it('GET returns PRIVATE and only this tenant stock; another supplier tenant sees none of it', async () => {
    const a = await makeOrg('own');
    const b = await makeOrg('other');
    as(a);
    await post([row(1), row(2)]);
    const mine = await (await get()).json();
    expect(mine.visibility).toBe('PRIVATE');
    expect(mine.supplierId).toBe(a.supplier);
    expect(mine.inventory).toHaveLength(2);
    as(b);
    const theirs = await (await get()).json();
    expect(theirs.visibility).toBe('PRIVATE');
    expect(theirs.inventory).toEqual([]);
    expect((await (await post([row(1)])).json()).created).toBe(1);
    as(a);
    expect((await (await get()).json()).inventory).toHaveLength(2);
    expect(await stockCount({ supplierId: b.supplier! })).toBe(1);
  });

  it('the real unique constraint rejects a repeated supplierSku within the tenant', async () => {
    const a = await makeOrg('dup');
    as(a);
    expect((await (await post([row(1)])).json()).created).toBe(1);
    const body = await (await post([row(1)])).json();
    expect(body.created).toBe(0);
    expect(body.errors).toEqual([expect.objectContaining({ error: 'DUPLICATE_SUPPLIER_SKU' })]);
    expect(await stockCount({ supplierId: a.supplier! })).toBe(1);
  });

  it('does not provision a tenant or user for an unknown signed-in identity, on GET or POST', async () => {
    const unknown = { clerkId: `clerk-unknown-${run}`, email: `unknown-${run}@it-sstock.test` };
    const slug = `hv-${createHash('sha256').update(unknown.clerkId).digest('hex')}`;
    as(unknown, { platformRole: 'SUPPLIER' });
    expect((await get()).status).toBe(401);
    expect((await post([row(9)])).status).toBe(401);
    expect(await prisma.tenant.findUnique({ where: { slug } })).toBeNull();
    expect(await prisma.user.findUnique({ where: { email: unknown.email } })).toBeNull();
  });

  it('rejects a pending non-supplier on the stock route and writes nothing', async () => {
    const h = await makeOrg('hotel', { tenantType: 'HOTEL_GROUP', platformRole: 'HOTEL' });
    as(h);
    expect((await get()).status).toBe(401);
    expect((await post([row(7)])).status).toBe(401);
    expect(await stockCount({ tenantId: h.tenant })).toBe(0);
  });

  it('refuses suspended users and users without a supplier profile, and writes nothing', async () => {
    const s = await makeOrg('susp', { userStatus: 'SUSPENDED' });
    const n = await makeOrg('noprof', { profile: false });
    as(s);
    expect((await get()).status).toBe(401);
    expect((await post([row(20)])).status).toBe(401);
    as(n);
    expect((await get()).status).toBe(403);
    expect((await post([row(21)])).status).toBe(403);
    expect(await stockCount({ tenantId: { in: [s.tenant, n.tenant] } })).toBe(0);
  });

  it('a user in one tenant pointing at another tenant supplier cannot write to it or read its rows', async () => {
    const owner = await makeOrg('owner');
    as(owner);
    await post([row(40)]);
    const cross = await makeOrg('cross', { profile: false, pointUserAt: owner.supplier! });
    as(cross);
    expect((await post([row(41)])).status).toBe(403);
    // GET has no supplier lookup: tenant-scoped query, so a mismatch returns an empty list (or 403), never the owner's rows.
    const res = await get();
    expect([200, 403]).toContain(res.status);
    if (res.status === 200) expect((await res.json()).inventory).toEqual([]);
    expect(await stockCount({ tenantId: cross.tenant })).toBe(0);
    expect(await stockCount({ supplierId: owner.supplier! })).toBe(1);
  });

  it('refuses to verify a system-generated tax ID, then verifies and revokes with a real one', async () => {
    const note = 'Tax card and registry checked by admin';
    const admin = await makeOrg('admin', { tenantType: 'PLATFORM', platformRole: 'ADMIN', userStatus: 'ACTIVE' });
    const a = await makeOrg('verify', { taxId: `HV-PENDING-${run.slice(0, 12).toUpperCase()}` });
    as(a);
    expect([401, 403]).toContain((await verify({ id: a.supplier, verified: true, reviewNote: note })).status);
    as(admin);
    expect((await verify({ id: a.supplier, verified: true, reviewNote: note })).status).toBe(409);
    expect((await prisma.supplier.findUniqueOrThrow({ where: { id: a.supplier! } })).isVerified).toBe(false);
    expect(await prisma.auditLog.count({ where: { entityId: a.supplier! } })).toBe(0);

    await prisma.supplier.update({ where: { id: a.supplier! }, data: { taxId: `IT-${run.slice(0, 20)}` } });
    expect((await verify({ id: a.supplier, verified: true, reviewNote: note })).status).toBe(200);
    expect((await prisma.supplier.findUniqueOrThrow({ where: { id: a.supplier! } })).isVerified).toBe(true);
    const audits = await prisma.auditLog.findMany({ where: { entityId: a.supplier! } });
    expect(audits).toHaveLength(1);
    expect(audits[0].actorId).toBe(admin.user);
    expect(audits[0].tenantId).toBe(a.tenant);

    expect((await verify({ id: a.supplier, verified: false, reviewNote: note })).status).toBe(200);
    expect((await prisma.supplier.findUniqueOrThrow({ where: { id: a.supplier! } })).isVerified).toBe(false);
  });

  it('verification publishes nothing: saved stock stays SUBMITTED and private after the supplier is verified', async () => {
    const admin = await makeOrg('admin2', { tenantType: 'PLATFORM', platformRole: 'ADMIN', userStatus: 'ACTIVE' });
    const a = await makeOrg('after');
    as(a);
    await post([row(50), row(51)]);
    as(admin);
    expect((await verify({ id: a.supplier, verified: true, reviewNote: 'Tax card and registry checked by admin' })).status).toBe(200);
    as(a);
    const body = await (await get()).json();
    expect(body.visibility).toBe('PRIVATE');
    expect(body.inventory.map((i: { status: string }) => i.status)).toEqual(['SUBMITTED', 'SUBMITTED']);
  });

  it('concurrent uploads keep one valid audit chain and the same supplierSku wins exactly once', async () => {
    const a = await makeOrg('conc');
    as(a);
    const same = row(30);
    const results = await Promise.all([post([same]), post([same]), post([row(31), row(32)])]);
    const bodies = await Promise.all(results.map((r) => r.json()));
    expect(bodies[0].created + bodies[1].created).toBe(1);
    expect(bodies[2].created).toBe(2);
    expect(await stockCount({ supplierId: a.supplier!, supplierSku: same.supplierSku })).toBe(1);
    // verifyAuditChain() walks the whole shared table, and unrelated code paths (order status updates)
    // write AuditLog rows without a hash, so its result depends on which spec ran first. Verify the
    // entries this test produced instead: each one links to the row that precedes it and recomputes to
    // its stored hash, and no two entries fork from the same predecessor.
    const canonical = (v: unknown): string => {
      if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
      if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
      const r = v as Record<string, unknown>;
      return `{${Object.keys(r).filter((k) => r[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(r[k])}`).join(',')}}`;
    };
    const entries = await prisma.auditLog.findMany({ where: { tenantId: a.tenant, entityName: 'SUPPLIER_STOCK' }, orderBy: { createdAt: 'asc' } });
    expect(entries).toHaveLength(3);
    for (const e of entries) {
      const prev = await prisma.auditLog.findFirst({ where: { createdAt: { lt: e.createdAt } }, orderBy: { createdAt: 'desc' }, select: { hash: true } });
      expect(e.previousHash).toBe(prev?.hash || 'genesis');
      expect(e.hash).toBe(computeEntryHash({
        id: e.id, entityName: e.entityName as string | null, entityId: e.entityId, actionType: e.actionType as string | null,
        actorId: e.actorId, actorRole: e.actorRole, changes: e.changes ? canonical(e.changes) : null,
        ipAddress: e.ipAddress, userAgent: e.userAgent, createdAt: e.createdAt, previousHash: e.previousHash as string,
      }));
    }
    expect(new Set(entries.map((e) => e.previousHash)).size).toBe(entries.length);
  });
});
