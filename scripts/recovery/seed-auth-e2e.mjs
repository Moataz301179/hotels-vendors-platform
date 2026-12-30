#!/usr/bin/env node
/**
 * Seed isolated application identities for the authenticated browser suite.
 *
 * Runs only against a disposable local database with dedicated NON-PRODUCTION
 * Clerk test keys (pk_test_/sk_test_). Production credentials are refused.
 * The five Clerk test users must already exist in the dedicated test instance;
 * this script binds them to isolated tenants and organisations and never
 * prints secrets or user ids.
 */
import { PrismaClient } from '@prisma/client';

const databaseUrl = process.env.DATABASE_URL || '';
const publishable = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
const secret = process.env.CLERK_SECRET_KEY || '';
let local = false;
try {
  const host = new URL(databaseUrl).hostname;
  local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host);
} catch {
  local = false;
}
if (process.env.HV_AUTH_E2E_SEED !== '1' || !local) throw new Error('Refusing: seed requires HV_AUTH_E2E_SEED=1 and a local disposable DATABASE_URL.');
if (!publishable.startsWith('pk_test_') || !secret.startsWith('sk_test_')) throw new Error('Refusing: dedicated non-production Clerk test keys (pk_test_ / sk_test_) are required.');

const prisma = new PrismaClient();

async function clerkUserIdFor(email, role) {
  const headers = { Authorization: `Bearer ${secret}`, Accept: 'application/json', 'Content-Type': 'application/json' };
  const lookup = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}&limit=1`, { headers });
  if (!lookup.ok) throw new Error(`Clerk test user lookup failed with HTTP ${lookup.status}`);
  const rows = await lookup.json();
  if (Array.isArray(rows) && rows[0]?.id) return rows[0].id;

  // Dedicated test instance: create the isolated e2e user when it does not exist yet.
  const createdResponse = await fetch('https://api.clerk.com/v1/users', {
    method: 'POST', headers,
    body: JSON.stringify({ email_address: [email], username: `e2e-${role}`, first_name: `E2E ${role}`, last_name: 'Test', skip_password_requirement: true }),
  });
  if (!createdResponse.ok) throw new Error(`Clerk test user creation failed with HTTP ${createdResponse.status}`);
  const created = await createdResponse.json();
  if (!created?.id) throw new Error(`Clerk test user creation returned no id for ${role}`);
  const address = Array.isArray(created.email_addresses) ? created.email_addresses[0] : null;
  if (address?.id && address.verification?.status !== 'verified') {
    const verified = await fetch(`https://api.clerk.com/v1/email_addresses/${address.id}`, {
      method: 'PATCH', headers, body: JSON.stringify({ verified: true }),
    });
    if (!verified.ok) throw new Error(`Clerk test email verification failed with HTTP ${verified.status}`);
  }
  return created.id;
}

const identities = [
  { role: 'hotel', email: process.env.HV_E2E_EMAIL_HOTEL ?? 'e2e-hotel@hotelsvendors-e2e.com', platformRole: 'HOTEL', tenantType: 'HOTEL_GROUP', userRole: 'OWNER' },
  { role: 'supplier', email: process.env.HV_E2E_EMAIL_SUPPLIER ?? 'e2e-supplier@hotelsvendors-e2e.com', platformRole: 'SUPPLIER', tenantType: 'SUPPLIER', userRole: 'OWNER' },
  { role: 'carrier', email: process.env.HV_E2E_EMAIL_CARRIER ?? 'e2e-carrier@hotelsvendors-e2e.com', platformRole: 'SHIPPING', tenantType: 'SHIPPING_PROVIDER', userRole: 'LOGISTICS_COORDINATOR' },
  { role: 'funder', email: process.env.HV_E2E_EMAIL_FUNDER ?? 'e2e-funder@hotelsvendors-e2e.com', platformRole: 'FACTORING', tenantType: 'FACTORING_COMPANY', userRole: 'OWNER' },
  { role: 'admin', email: process.env.HV_E2E_EMAIL_ADMIN ?? 'e2e-admin@hotelsvendors-e2e.com', platformRole: 'ADMIN', tenantType: 'PLATFORM', userRole: 'OWNER' },
];

try {
  for (const identity of identities) {
    const clerkUserId = await clerkUserIdFor(identity.email, identity.role);
    const tenantId = `e2e-auth-${identity.role}-tenant`;
    const slug = `e2e-auth-${identity.role}`;
    await prisma.tenant.upsert({
      where: { id: tenantId },
      update: {},
      create: {
        id: tenantId, name: `E2E ${identity.role}`, slug, type: identity.tenantType, status: 'ACTIVE',
        ...(identity.platformRole === 'ADMIN' ? {} : { taxId: `E2E-TAX-${identity.role}`, verificationStatus: 'VERIFIED', verifiedAt: new Date(), verifiedBy: 'e2e-seed' }),
      },
    });
    const role = await prisma.role.upsert({
      where: { tenantId_name: { tenantId, name: `E2E ${identity.role} role` } },
      update: {},
      create: { tenantId, name: `E2E ${identity.role} role`, isGlobal: false },
    });
    // Grant the one read permission the authenticated Solver journey requires
    // (order:read) to the seeded HOTEL role. This mirrors the seeded Owner /
    // Hotel Manager role contract and does not bypass any application gate.
    if (identity.platformRole === 'HOTEL') {
      const orderRead = await prisma.permission.upsert({
        where: { code: 'order:read' },
        update: {},
        create: { code: 'order:read', name: 'View Orders', description: 'View purchase orders' },
      });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: orderRead.id } },
        update: { deletedAt: null },
        create: { roleId: role.id, permissionId: orderRead.id },
      });
    }
    let hotelId = null;
    let supplierId = null;
    let factoringCompanyId = null;
    if (identity.platformRole === 'HOTEL') {
      const hotel = await prisma.hotel.upsert({
        where: { taxId: 'E2E-HOTEL-TAX' }, update: {},
        create: { tenantId, name: 'E2E Hotel', taxId: 'E2E-HOTEL-TAX', commercialReg: 'E2E-CR-HOTEL', city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', email: identity.email },
      });
      hotelId = hotel.id;
      await prisma.property.upsert({
        where: { id: `e2e-property-${identity.role}` }, update: {},
        create: { id: `e2e-property-${identity.role}`, tenantId, hotelId, name: 'E2E Property', address: 'Cairo', city: 'Cairo', governorate: 'Cairo', roomCount: 120 },
      });
    } else if (identity.platformRole === 'SUPPLIER') {
      const supplier = await prisma.supplier.upsert({
        where: { email: identity.email }, update: {},
        create: { tenantId, name: 'E2E Supplier', taxId: 'E2E-SUPPLIER-TAX', commercialReg: 'E2E-CR-SUPPLIER', email: identity.email, city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', isVerified: true },
      });
      supplierId = supplier.id;
    } else if (identity.platformRole === 'FACTORING') {
      const funder = await prisma.factoringCompany.upsert({
        where: { taxId: 'E2E-FUNDER-TAX' }, update: {},
        create: { tenantId, name: 'E2E Funder', taxId: 'E2E-FUNDER-TAX', status: 'ACTIVE', contactEmail: identity.email },
      });
      factoringCompanyId = funder.id;
    }
    const user = await prisma.user.upsert({
      where: { email: identity.email },
      update: { clerkUserId, status: 'ACTIVE', roleId: role.id, platformRole: identity.platformRole, tenantId, role: identity.userRole },
      create: {
        email: identity.email, name: `E2E ${identity.role}`, clerkUserId, status: 'ACTIVE', platformRole: identity.platformRole, tenantId, roleId: role.id,
        role: identity.userRole, hotelId, supplierId, factoringCompanyId,
      },
    });
    if (identity.platformRole === 'SHIPPING') {
      const existing = await prisma.carrierProfile.findFirst({ where: { userId: user.id, tenantId } });
      if (!existing) {
        await prisma.carrierProfile.create({
          data: { userId: user.id, tenantId, city: 'Cairo', governorate: 'Cairo', taxId: 'E2E-CARRIER-TAX', zones: ['Cairo'], vehicleTypes: ['STANDARD'], status: 'VERIFIED', verifiedAt: new Date(), verifiedBy: 'e2e-seed', documents: [] },
        });
      }
    }
    console.log(`AUTH_E2E_SEEDED: ${identity.role}`);
  }
} finally {
  await prisma.$disconnect();
}
