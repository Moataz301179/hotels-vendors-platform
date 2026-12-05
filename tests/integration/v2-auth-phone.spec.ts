import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { assertIntegrationTarget } from '../../scripts/neon-recovery-acceptance.mjs';

// Phone-identity actor resolution against a disposable database. Real
// lib/v2-auth.ts, real Prisma, real status and binding gates. Only the Clerk
// identity provider is mocked, the same way the RFQ cycle spec mocks it.
if (process.env.HV_RUN_DB_INTEGRATION !== '1') {
  throw new Error('Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.');
}
const integrationDatabaseUrl = process.env.DATABASE_URL;
if (!integrationDatabaseUrl) {
  throw new Error('Refusing to run database integration tests without DATABASE_URL.');
}
assertIntegrationTarget(integrationDatabaseUrl);
if (!['localhost', '127.0.0.1', '[::1]', '::1'].includes(new URL(integrationDatabaseUrl).hostname)) {
  throw new Error('Refusing to run the v2-auth phone spec against a non-loopback database.');
}

const clerk = vi.hoisted(() => ({ userId: null as string | null, user: null as unknown }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(async () => ({ userId: clerk.userId })),
  currentUser: vi.fn(async () => clerk.user),
}));

import { prisma } from '@/lib/prisma';
import { getActor, normalizePhone } from '@/lib/v2-auth';

const run = randomUUID().replaceAll('-', '');
const tag = (name: string) => `it-auth-${name}-${run}`;

type Row = { tenant: string; user: string; role: string };
const mkRow = (key: string): Row => ({ tenant: tag(`tenant-${key}`), user: tag(`user-${key}`), role: tag(`role-${key}`) });
const rows = { emailOnly: mkRow('email'), phoneOnly: mkRow('phone'), both: mkRow('both'), unbound: mkRow('unbound'), pending: mkRow('pending') };
const clerkId = (key: string) => tag(`clerk-${key}`);
// Stored and Clerk-supplied emails are lower case; the actor lookup lowercases before matching.
const email = (key: string) => `${key}-${run}@it-auth.test`.toLowerCase();
const phoneSeed = (Number.parseInt(run.slice(0, 6), 16) % 900000) + 100000;
const phone = (n: number) => `+2010${phoneSeed}${String(n).padStart(3, '0')}`;

const identity = (options: { email?: string; phone?: string; verifiedPhone?: boolean; verifiedEmail?: boolean }) => ({
  firstName: 'Test',
  lastName: 'Identity',
  unsafeMetadata: {},
  primaryEmailAddressId: options.email ? 'primary' : null,
  emailAddresses: options.email
    ? [{ id: 'primary', emailAddress: options.email, verification: { status: options.verifiedEmail === false ? 'unverified' : 'verified' } }]
    : [],
  primaryPhoneNumberId: options.phone ? 'phone-primary' : null,
  phoneNumbers: options.phone
    ? [{ id: 'phone-primary', phoneNumber: options.phone, verification: { status: options.verifiedPhone === false ? 'unverified' : 'verified' } }]
    : [],
});

const act = async (userId: string | null, user: unknown) => {
  clerk.userId = userId;
  clerk.user = user;
  return getActor();
};

describe.sequential('actor resolution for phone identities', () => {
  beforeAll(async () => {
    const clerkKey: Record<string, string> = { emailOnly: 'email', phoneOnly: 'phone', both: 'both', unbound: 'unbound', pending: 'pending' };
    for (const [key, row] of Object.entries(rows)) {
      const subject = clerkId(clerkKey[key] ?? key);
      const phoneNumber = phone({ phoneOnly: 1, both: 2, unbound: 3, pending: 4 }[key as 'phoneOnly'] ?? 0);
      await prisma.tenant.create({ data: { id: row.tenant, name: `Tenant ${key} ${run}`, slug: row.tenant, type: 'SUPPLIER', status: 'ACTIVE', taxId: `IT-TAX-${key}-${run.slice(0, 16)}`, verificationStatus: 'VERIFIED' } });
      const role = await prisma.role.create({ data: { name: row.role, tenantId: row.tenant } });
      const base = { tenantId: row.tenant, roleId: role.id, platformRole: 'SUPPLIER' as const, status: 'ACTIVE' as const, name: `User ${key}` };
      if (key === 'emailOnly') {
        await prisma.user.create({ data: { ...base, id: row.user, email: email(key), clerkUserId: subject } });
      } else if (key === 'phoneOnly') {
        // Deliberately stored with capitals: the actor lookup lowercases the Clerk
        // email before matching, so this row cannot be reached by email at all. The
        // phone-only case can then only pass through the phone path.
        await prisma.user.create({ data: { ...base, id: row.user, email: email(key).toUpperCase(), phone: phoneNumber, clerkUserId: subject } });
      } else if (key === 'both') {
        await prisma.user.create({ data: { ...base, id: row.user, email: email(key), phone: phoneNumber, clerkUserId: subject } });
      } else if (key === 'unbound') {
        await prisma.user.create({ data: { ...base, id: row.user, email: email(key), phone: phoneNumber } });
      } else if (key === 'pending') {
        await prisma.user.create({ data: { ...base, id: row.user, email: email(key), phone: phoneNumber, clerkUserId: clerkId(key), status: 'PENDING_VERIFICATION' } });
      }
    }
  }, 60_000);

  afterAll(async () => { await prisma.$disconnect(); }, 30_000);

  it('resolves an email-only identity exactly as before', async () => {
    const actor = await act(clerkId('email'), identity({ email: email('emailOnly') }));
    expect(actor?.id).toBe(rows.emailOnly.user);
    expect(actor?.tenantId).toBe(rows.emailOnly.tenant);
  });

  it('resolves a phone-only identity by phone, to the same tenant', async () => {
    const actor = await act(clerkId('phone'), identity({ phone: phone(1) }));
    expect(actor?.id).toBe(rows.phoneOnly.user);
    expect(actor?.tenantId).toBe(rows.phoneOnly.tenant);
  });

  it('prefers the email path when the identity carries both', async () => {
    const actor = await act(clerkId('both'), identity({ email: email('both'), phone: phone(2) }));
    expect(actor?.id).toBe(rows.both.user);
  });

  it('returns null for a phone that no row carries, and for an unbound row', async () => {
    expect(await act(clerkId('ghost'), identity({ phone: phone(9) }))).toBeNull();
    expect(await act(clerkId('unbound'), identity({ phone: phone(3) }))).toBeNull();
  });

  it('returns null for an unverified phone, a pending row and no session', async () => {
    expect(await act(clerkId('phone'), identity({ phone: phone(1), verifiedPhone: false }))).toBeNull();
    expect(await act(clerkId('pending'), identity({ phone: phone(4) }))).toBeNull();
    expect(await act(null, identity({ phone: phone(1) }))).toBeNull();
  });

  it('normalizes a phone written with spaces to the stored form', () => {
    expect(normalizePhone('+20 106 000 1828')).toBe('+201060001828');
    expect(normalizePhone('0106-000-1828')).toBe('+01060001828');
    expect(normalizePhone(null)).toBeNull();
    expect(normalizePhone('123')).toBeNull();
  });
});
