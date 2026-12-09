import { describe, it, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
const session = vi.hoisted(() => ({ id: '', email: '', verified: true, meta: {} as Record<string, unknown> }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: session.id }),
  currentUser: async () => ({
    primaryEmailAddressId: 'primary',
    firstName: 'Boundary',
    unsafeMetadata: session.meta,
    emailAddresses: [{ id: 'primary', emailAddress: session.email, verification: { status: session.verified ? 'verified' : 'unverified' } }],
  }),
}));
import { prisma } from '@/lib/prisma';
import { getActor, getOnboardingActor } from '@/lib/v2-auth';

const url = new URL(process.env.DATABASE_URL || 'http://invalid');
if (process.env.HV_RUN_DB_INTEGRATION !== '1' || !['127.0.0.1', 'localhost'].includes(url.hostname) || !url.pathname.includes('scratch')) throw Error('Local scratch database required');

describe('authentication boundary: a public signup cannot create or bind a FACTORING row', () => {
  it('refuses FACTORING at signup, refuses an unverified or mismatched bind, and binds only the provisioned account', async () => {
    const suffix = randomUUID();

    // 1. A public signup that asks for FACTORING is refused and creates nothing.
    session.id = `clerk-signup-${suffix}`;
    session.email = `signup-${suffix}@example.test`;
    session.verified = true;
    session.meta = { platformRole: 'FACTORING' };
    expect(await getOnboardingActor('FACTORING' as never)).toBeNull();
    expect(await getActor()).toBeNull();
    expect(await prisma.user.count({ where: { email: session.email } })).toBe(0);

    // 2. A provisioned funder row, exactly as the admin route writes it.
    const tenant = await prisma.tenant.create({ data: { name: 'TEST - boundary factoring', slug: `boundary-${suffix}`, type: 'FACTORING_COMPANY' } });
    const role = await prisma.role.create({ data: { tenantId: tenant.id, name: 'FACTORING_USER', isGlobal: false } });
    const company = await prisma.factoringCompany.create({ data: { tenantId: tenant.id, name: 'TEST - boundary factoring', legalName: 'TEST - boundary factoring', taxId: `test-${suffix}`, contactEmail: `funder-${suffix}@example.test`, status: 'ACTIVE' } });
    const funder = await prisma.user.create({ data: { tenantId: tenant.id, roleId: role.id, email: `funder-${suffix}@example.test`, name: 'TEST - boundary funder person', platformRole: 'FACTORING', factoringCompanyId: company.id, status: 'ACTIVE' } });
    expect(funder.clerkUserId).toBeNull();

    // 3. An unverified email cannot claim it.
    session.id = `clerk-claim-${suffix}`;
    session.email = funder.email;
    session.verified = false;
    session.meta = {};
    expect(await getActor()).toBeNull();
    expect((await prisma.user.findUniqueOrThrow({ where: { id: funder.id } })).clerkUserId).toBeNull();

    // 4. A verified email that signed up as another role cannot claim it.
    session.verified = true;
    session.meta = { platformRole: 'HOTEL' };
    expect(await getActor()).toBeNull();
    expect((await prisma.user.findUniqueOrThrow({ where: { id: funder.id } })).clerkUserId).toBeNull();

    // 5. The provisioned person signing in with that verified email binds it.
    session.meta = {};
    const actor = await getActor();
    expect(actor?.platformRole).toBe('FACTORING');
    expect(actor?.factoringCompanyId).toBe(company.id);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: funder.id } })).clerkUserId).toBe(session.id);
    console.log('PASS: public signup cannot create or bind a FACTORING row; only the provisioned account binds, and only with a verified email.');
  });
});
