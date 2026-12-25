/**
 * PG-03 authenticated procurement lifecycle fixture (LOCAL-ONLY).
 *
 * Seeds the local `hv_pg03_e2e` Postgres database with users bound to the
 * Clerk test-instance identities used by the `@clerk/testing` ticket sign-in
 * flow. No secrets are read or written here; the Clerk test instance keys stay
 * in the local environment.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const DB_URL = 'postgresql://postgres@127.0.0.1:55432/hv_pg03_e2e';
if (!/^postgresql:\/\/postgres@127\.0\.0\.1:55432\/hv_pg03_e2e$/.test(DB_URL)) {
  throw new Error('PG-03 fixture only targets the local hv_pg03_e2e scratch database.');
}
process.env.DATABASE_URL = DB_URL;

const prisma = new PrismaClient();

export const PG03 = {
  tenants: {
    platform: 'pg03-platform',
    hotel: 'pg03-hotel',
    supplier: 'pg03-supplier',
    funder: 'pg03-funder',
    carrier: 'pg03-carrier',
    otherHotel: 'pg03-other-hotel',
  },
  roles: {
    hotelOps: 'pg03-role-hotel-ops',
    hotelFinance: 'pg03-role-hotel-finance',
    supplier: 'pg03-role-supplier',
    admin: 'pg03-role-admin',
    funder: 'pg03-role-funder',
    carrier: 'pg03-role-carrier',
    otherHotel: 'pg03-role-other-hotel',
  },
  users: {
    buyerId: 'pg03-user-buyer',
    approverId: 'pg03-user-approver',
    financeId: 'pg03-user-finance',
    receiverId: 'pg03-user-receiver',
    supplierId: 'pg03-user-supplier',
    adminId: 'pg03-user-admin',
    funderId: 'pg03-user-funder',
    otherHotelId: 'pg03-user-other-hotel',
    carrierId: 'pg03-user-carrier',
  },
  clerk: {
    buyer: { id: 'user_3N346qUvOrf35RCgfbVu4LGnSVN', email: 'redsea.grand+clerk_test@example.com' },
    approver: { id: 'user_3N2yo8vYFKx6oCGIgqqNp1SwRBN', email: 'hovin-approver+clerk_test@example.com' },
    finance: { id: 'user_3N4qbAELUOoSFA3mTenZ4HUG0BW', email: 'finance.redsea+clerk_test@example.com' },
    receiver: { id: 'user_3NACROH2JGgDhAf2pOouzz36Hlq', email: 'field.lane+clerk_test@example.com' },
    supplier: { id: 'user_3My5YcZXpWQ9D6QWVPaJV82PCvM', email: 'hovin-supplier+clerk_test@example.com' },
    admin: { id: 'user_3My5soy3IFFvZGSCadkYZ5YMrxM', email: 'hovin-admin+clerk_test@example.com' },
    funder: { id: 'user_3N33SrSZ3UZEB22iEPPfFdLEUBz', email: 'delta.capital+clerk_test@example.com' },
    otherHotel: { id: 'user_3N34GXeDe4IPxq6N68XDVG8cVc2', email: 'cairo.linen+clerk_test@example.com' },
    carrier: { id: 'user_3N4r9hB5AjixQ1NJwA22KkJYavm', email: 'ops.redsea+clerk_test@example.com' },
  },
  ids: {
    hotelId: 'pg03-hotel-property',
    otherHotelId: 'pg03-other-hotel-property',
    supplierId: 'pg03-supplier-nile',
    productId: 'pg03-product-towels',
    departmentId: 'pg03-department-procurement',
    policyId: 'pg03-approval-policy',
    funderCompanyId: 'pg03-funder-company',
    carrierProfileId: 'pg03-carrier-profile',
    evidenceId: 'pg03-product-evidence',
  },
  product: {
    sku: 'PG03-TOWEL-001',
    name: 'Hotel-grade bath towels',
    unitOfMeasure: 'box',
    sourceUrl: 'https://supplier.pg03.example.test/products/lifecycle',
    imageUrl: 'https://supplier.pg03.example.test/images/lifecycle.jpg',
  },
};

export async function seedPg03Fixture() {
  const now = new Date();
  const future = new Date(now.getTime() + 30 * 86_400_000);

  await prisma.tenant.createMany({
    data: [
      { id: PG03.tenants.platform, name: 'PG-03 Platform', slug: 'pg03-platform', type: 'PLATFORM', status: 'ACTIVE', taxId: 'PG03-PLATFORM-TAX', verificationStatus: 'VERIFIED' },
      { id: PG03.tenants.hotel, name: 'Red Sea Grand Hotel Group', slug: 'pg03-hotel', type: 'HOTEL_GROUP', status: 'ACTIVE', taxId: 'PG03-HOTEL-TAX', verificationStatus: 'VERIFIED' },
      { id: PG03.tenants.supplier, name: 'Nile Hospitality Supplies', slug: 'pg03-supplier', type: 'SUPPLIER', status: 'ACTIVE', taxId: 'PG03-SUPPLIER-TAX', verificationStatus: 'VERIFIED' },
      { id: PG03.tenants.funder, name: 'Delta Capital Test Funder', slug: 'pg03-funder', type: 'FACTORING_COMPANY', status: 'ACTIVE', taxId: 'PG03-FUNDER-TAX', verificationStatus: 'VERIFIED' },
      { id: PG03.tenants.carrier, name: 'Nile Logistics Test Carrier', slug: 'pg03-carrier', type: 'SHIPPING_PROVIDER', status: 'ACTIVE', taxId: 'PG03-CARRIER-TAX', verificationStatus: 'VERIFIED' },
      { id: PG03.tenants.otherHotel, name: 'Cairo Linen Hotel Group', slug: 'pg03-other-hotel', type: 'HOTEL_GROUP', status: 'ACTIVE', taxId: 'PG03-OTHER-HOTEL-TAX', verificationStatus: 'VERIFIED' },
    ],
  });

  for (const [id, name, tenantId] of [
    [PG03.roles.hotelOps, 'PG03_HOTEL_OPS', PG03.tenants.hotel],
    [PG03.roles.hotelFinance, 'PG03_HOTEL_FINANCE', PG03.tenants.hotel],
    [PG03.roles.supplier, 'PG03_SUPPLIER_OPS', PG03.tenants.supplier],
    [PG03.roles.admin, 'PG03_ADMIN', PG03.tenants.platform],
    [PG03.roles.funder, 'PG03_FUNDER', PG03.tenants.funder],
    [PG03.roles.carrier, 'PG03_CARRIER', PG03.tenants.carrier],
    [PG03.roles.otherHotel, 'PG03_OTHER_HOTEL', PG03.tenants.otherHotel],
  ]) {
    await prisma.role.create({ data: { id, name, tenantId } });
  }

  const permissionDefs = [
    ['order:create', 'Create procurement requests'],
    ['order:read', 'Read procurement records'],
    ['order:approve', 'Approve procurement orders'],
    ['order:confirm', 'Confirm procurement orders'],
    ['order:update', 'Update procurement and receiving records'],
    ['quote:submit', 'Submit supplier quotes'],
    ['finance:read', 'Read finance records'],
    ['finance:manage', 'Manage finance records'],
  ];
  const permissionIds = {};
  for (const [code, name] of permissionDefs) {
    const p = await prisma.permission.upsert({ where: { code }, update: {}, create: { code, name } });
    permissionIds[code] = p.id;
  }
  const grant = async (roleId, codes) => {
    for (const code of codes) {
      await prisma.rolePermission.createMany({ data: [{ roleId, permissionId: permissionIds[code] }], skipDuplicates: true });
    }
  };
  await grant(PG03.roles.hotelOps, ['order:create', 'order:read', 'order:approve', 'order:update', 'finance:read']);
  await grant(PG03.roles.hotelFinance, ['order:read', 'order:approve', 'finance:read', 'finance:manage']);
  await grant(PG03.roles.supplier, ['quote:submit', 'order:read', 'order:confirm', 'order:update']);
  await grant(PG03.roles.admin, ['order:read', 'order:approve', 'order:update', 'finance:read', 'finance:manage']);
  await grant(PG03.roles.otherHotel, ['order:create', 'order:read', 'order:approve', 'order:update', 'finance:read', 'finance:manage']);

  // Hotel properties + procurement approval configuration.
  const hotel = await prisma.hotel.create({
    data: { id: PG03.ids.hotelId, tenantId: PG03.tenants.hotel, name: 'Red Sea Grand Resort', taxId: 'PG03-HOTEL-PROPERTY-TAX', city: 'Hurghada', governorate: 'Red Sea', status: 'ACTIVE', riskTier: 'LOW' },
  });
  await prisma.hotel.create({
    data: { id: PG03.ids.otherHotelId, tenantId: PG03.tenants.otherHotel, name: 'Cairo Linen Hotel', taxId: 'PG03-OTHER-HOTEL-PROPERTY-TAX', city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', riskTier: 'LOW' },
  });
  await prisma.creditFacility.create({ data: { tenantId: PG03.tenants.hotel, hotelId: hotel.id, status: 'ACTIVE' } });
  await prisma.creditLine.create({ data: { tenantId: PG03.tenants.hotel, hotelId: hotel.id, limit: 10_000_000, used: 0, status: 'ACTIVE', validFrom: now, validTo: future } });
  const department = await prisma.department.create({
    data: { id: PG03.ids.departmentId, tenantId: PG03.tenants.hotel, name: 'Procurement', code: 'PG03-PROC' },
  });
  await prisma.departmentCategoryAccess.create({ data: { departmentId: department.id, category: 'GUEST_SUPPLIES' } });

  // Supplier, product and resolved source evidence.
  const supplier = await prisma.supplier.create({
    data: { id: PG03.ids.supplierId, tenantId: PG03.tenants.supplier, name: 'Nile Hospitality Supplies', taxId: 'PG03-SUPPLIER-ENTITY-TAX', email: 'supplier@pg03.example.test', website: 'https://supplier.pg03.example.test', city: 'Cairo', governorate: 'Cairo', status: 'ACTIVE', isVerified: true },
  });
  const product = await prisma.product.create({
    data: {
      id: PG03.ids.productId, tenantId: PG03.tenants.supplier, supplierId: supplier.id, sku: PG03.product.sku, name: PG03.product.name,
      category: 'GUEST_SUPPLIES', status: 'ACTIVE', source: 'MANUAL', sourceProvider: 'SUPPLIER_SUBMISSION',
      sourceKey: PG03.product.sourceUrl, unitOfMeasure: PG03.product.unitOfMeasure, unitPrice: 100,
      images: JSON.stringify([{ url: PG03.product.imageUrl, sourceUrl: PG03.product.sourceUrl }]),
    },
  });
  await prisma.evidenceRecord.create({
    data: {
      id: PG03.ids.evidenceId, tenantId: PG03.tenants.supplier, entityId: product.id, entityName: 'PRODUCT',
      sourceUrl: PG03.product.sourceUrl, sourceReference: 'pg03 fixture', provenanceClass: 'AUTHORIZED', status: 'RESOLVED',
    },
  });

  // Funder company with verified network licence.
  const funder = await prisma.factoringCompany.create({
    data: { id: PG03.ids.funderCompanyId, tenantId: PG03.tenants.funder, name: 'Delta Capital Test Funder', legalName: 'Delta Capital Test Funder', taxId: 'PG03-FUNDER-TAX-ID', status: 'ACTIVE' },
  });
  await prisma.funderNetworkLicence.create({
    data: {
      funderId: funder.id, fraLegalNameAr: 'دلتا كابيتال للاختبار', fraLegalNameEn: 'Delta Capital Test Funder', fraLicenceNumber: 654321,
      fraLicensedActivity: 'FACTORING', fraLicenceDate: new Date('2024-01-01'), fraCompanyNumber: 'PG03-COMPANY', fraSourceUrl: 'https://fra.gov.eg/register/pg03-test',
      fraDecisionNumber: 'PG03-1', fraDecisionYear: 2024, hvVerifiedBy: PG03.users.adminId, hvVerifiedOn: now, hvRecheckDue: future, hvStatus: 'VERIFIED',
    },
  });

  // Clerk-bound users. `clerkUserId` matches the test-instance subject exactly.
  await prisma.user.createMany({
    data: [
      { id: PG03.users.buyerId, email: PG03.clerk.buyer.email, clerkUserId: PG03.clerk.buyer.id, name: 'Red Sea Buyer', platformRole: 'HOTEL', tenantId: PG03.tenants.hotel, hotelId: hotel.id, departmentId: department.id, roleId: PG03.roles.hotelOps, role: 'GM', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.approverId, email: PG03.clerk.approver.email, clerkUserId: PG03.clerk.approver.id, name: 'Red Sea Approver', platformRole: 'HOTEL', tenantId: PG03.tenants.hotel, hotelId: hotel.id, roleId: PG03.roles.hotelOps, role: 'GM', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.financeId, email: PG03.clerk.finance.email, clerkUserId: PG03.clerk.finance.id, name: 'Red Sea Finance Controller', platformRole: 'HOTEL', tenantId: PG03.tenants.hotel, hotelId: hotel.id, roleId: PG03.roles.hotelFinance, role: 'FINANCIAL_CONTROLLER', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.receiverId, email: PG03.clerk.receiver.email, clerkUserId: PG03.clerk.receiver.id, name: 'Red Sea Receiving Clerk', platformRole: 'HOTEL', tenantId: PG03.tenants.hotel, hotelId: hotel.id, roleId: PG03.roles.hotelOps, role: 'RECEIVING_CLERK', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.supplierId, email: PG03.clerk.supplier.email, clerkUserId: PG03.clerk.supplier.id, name: 'Nile Supplier Clerk', platformRole: 'SUPPLIER', tenantId: PG03.tenants.supplier, supplierId: supplier.id, roleId: PG03.roles.supplier, role: 'CLERK', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.adminId, email: PG03.clerk.admin.email, clerkUserId: PG03.clerk.admin.id, name: 'Platform Admin', platformRole: 'ADMIN', tenantId: PG03.tenants.platform, roleId: PG03.roles.admin, role: 'OWNER', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.funderId, email: PG03.clerk.funder.email, clerkUserId: PG03.clerk.funder.id, name: 'Delta Capital Analyst', platformRole: 'FACTORING', tenantId: PG03.tenants.funder, factoringCompanyId: funder.id, roleId: PG03.roles.funder, role: 'OWNER', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.otherHotelId, email: PG03.clerk.otherHotel.email, clerkUserId: PG03.clerk.otherHotel.id, name: 'Cairo Linen Owner', platformRole: 'HOTEL', tenantId: PG03.tenants.otherHotel, hotelId: PG03.ids.otherHotelId, roleId: PG03.roles.otherHotel, role: 'OWNER', status: 'ACTIVE', emailVerifiedAt: now },
      { id: PG03.users.carrierId, email: PG03.clerk.carrier.email, clerkUserId: PG03.clerk.carrier.id, name: 'Nile Logistics Coordinator', platformRole: 'SHIPPING', tenantId: PG03.tenants.carrier, roleId: PG03.roles.carrier, role: 'LOGISTICS_COORDINATOR', status: 'ACTIVE', emailVerifiedAt: now },
    ],
  });

  await prisma.funderReadinessCheck.create({
    data: { tenantId: PG03.tenants.hotel, userId: PG03.users.approverId, platformRole: 'HOTEL', route: 'PURCHASE_FINANCING', egyptianBusiness: true, etaEnrolled: true, verdict: 'READY_TO_APPLY' },
  });
  await prisma.procurementApprovalPolicy.create({
    data: { id: PG03.ids.policyId, tenantId: PG03.tenants.hotel, departmentId: department.id, primaryApproverId: PG03.users.approverId, createdById: PG03.users.approverId },
  });
  await prisma.authorityRule.create({
    data: { tenantId: PG03.tenants.hotel, role: 'GM', name: 'PG03 approval rule', action: 'APPROVE', minValue: 0, maxValue: 10_000_000, priority: 100, isActive: true },
  });
  await prisma.carrierProfile.create({
    data: { id: PG03.ids.carrierProfileId, userId: PG03.users.carrierId, tenantId: PG03.tenants.carrier, city: 'Cairo', governorate: 'Cairo', taxId: 'PG03-CARRIER-PROFILE-TAX', zones: ['Cairo', 'Red Sea'], vehicleTypes: ['STANDARD'], status: 'VERIFIED', verifiedAt: now, verifiedBy: PG03.users.adminId, documents: [] },
  });

  return { hotelId: hotel.id, supplierId: supplier.id, productId: product.id, funderId: funder.id };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  seedPg03Fixture()
    .then((result) => { console.log('PG03_FIXTURE_OK', JSON.stringify(result)); })
    .catch((error) => { console.error('PG03_FIXTURE_FAILED', error); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
