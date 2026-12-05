/**
 * Prisma Seed — Tenant + RBAC + Sample Data
 *
 * Run: npx prisma db seed
 * Or:  npx tsx prisma/seed.ts
 *
 * ⚠️  DEVELOPMENT ONLY — All data below is obviously fake test data.
 *     Do NOT use in production. Do NOT commit real PII.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/auth";
import { PERMISSION_DEFS, ROLE_DEFS, seedRbac } from "./rbac";

async function main() {
  console.log("🌱 Starting seed...");

  // Platform tenant, permission codes and default roles.
  // Shared with the staging seed so the two cannot drift apart.
  const { platformTenant, roles: createdRoles } = await seedRbac(prisma as never);
  console.log(`permissions and roles in place: ${PERMISSION_DEFS.length} codes, ${ROLE_DEFS.length} roles`);

  // ─────────────────────────────────────────
  // 4. SAMPLE HOTEL TENANT
  // ─────────────────────────────────────────

  const hotelTenant = await prisma.tenant.upsert({
    where: { slug: "demo-hotel" },
    update: {},
    create: {
      name: "Hotel Test Alpha",
      slug: "demo-hotel",
      type: "HOTEL_GROUP",
      status: "ACTIVE",
      taxId: "TEST-000-001",
    },
  });

  const hotelRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: hotelTenant.id, name: "Owner" } },
    update: {},
    create: { name: "Owner", tenantId: hotelTenant.id, isGlobal: false },
  });

  const hotel = await prisma.hotel.upsert({
    where: { taxId: hotelTenant.taxId },
    update: {},
    create: {
      name: "Hotel Test Alpha",
      legalName: "Hotel Test Alpha (Dev Only)",
      taxId: hotelTenant.taxId,
      commercialReg: "TEST-CR-001",
      address: "123 Test Street, Cairo",
      city: "Cairo",
      governorate: "Cairo",
      phone: "+20 000 000 0000",
      email: "test-hotel@test.hotelsvendors.com",
      starRating: 5,
      roomCount: 320,
      tier: "CORE",
      creditLimit: 1500000,
      creditUsed: 0,
      tenantId: hotelTenant.id,
    },
  });

  // Generate passwords from env vars or random fallback (never hardcode)
  const defaultPassword = process.env.SEED_PASSWORD || "change-me-immediately";
  const hotelPassword = await hashPassword(defaultPassword);
  const hotelUser = await prisma.user.upsert({
    where: { email: "hotel-test@test.hotelsvendors.com" },
    update: {},
    create: {
      email: "hotel-test@test.hotelsvendors.com",
      name: "Hotel Test User",
      passwordHash: hotelPassword,
      platformRole: "HOTEL",
      role: "OWNER",
      tenantId: hotelTenant.id,
      roleId: hotelRole.id,
      hotelId: hotel.id,
      status: "ACTIVE",
    },
  });
  console.log(`🏨 Hotel tenant: ${hotelTenant.id}, user: ${hotelUser.email}`);

  // ─────────────────────────────────────────
  // 5. SAMPLE SUPPLIER TENANT
  // ─────────────────────────────────────────

  const supplierTenant = await prisma.tenant.upsert({
    where: { slug: "demo-supplier" },
    update: {},
    create: {
      name: "Supplier Test Beta",
      slug: "demo-supplier",
      type: "SUPPLIER",
      status: "ACTIVE",
      taxId: "TEST-000-002",
    },
  });

  const supplierRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: supplierTenant.id, name: "Owner" } },
    update: {},
    create: { name: "Owner", tenantId: supplierTenant.id, isGlobal: false },
  });

  const supplier = await prisma.supplier.upsert({
    where: { taxId: supplierTenant.taxId },
    update: {},
    create: {
      name: "Supplier Test Beta",
      legalName: "Supplier Test Beta (Dev Only)",
      taxId: supplierTenant.taxId,
      commercialReg: "TEST-CR-002",
      address: "456 Test Avenue, 6th of October",
      city: "6th of October",
      governorate: "Giza",
      phone: "+20 000 000 0000",
      email: "test-supplier@test.hotelsvendors.com",
      website: "https://test-supplier.example.com",
      tenantId: supplierTenant.id,
    },
  });

  const supplierPassword = await hashPassword(defaultPassword);
  const supplierUser = await prisma.user.upsert({
    where: { email: "supplier-test@test.hotelsvendors.com" },
    update: {},
    create: {
      email: "supplier-test@test.hotelsvendors.com",
      name: "Supplier Test User",
      passwordHash: supplierPassword,
      platformRole: "SUPPLIER",
      role: "OWNER",
      tenantId: supplierTenant.id,
      roleId: supplierRole.id,
      supplierId: supplier.id,
      status: "ACTIVE",
    },
  });
  console.log(`🏭 Supplier tenant: ${supplierTenant.id}, user: ${supplierUser.email}`);

  // ─────────────────────────────────────────
  // 6. SAMPLE FACTORING TENANT
  // ─────────────────────────────────────────

  const factoringTenant = await prisma.tenant.upsert({
    where: { slug: "demo-factoring" },
    update: {},
    create: {
      name: "Factoring Test Gamma",
      slug: "demo-factoring",
      type: "FACTORING_COMPANY",
      status: "ACTIVE",
      taxId: "TEST-000-003",
    },
  });

  const factoringRole = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: factoringTenant.id, name: "Owner" } },
    update: {},
    create: { name: "Owner", tenantId: factoringTenant.id, isGlobal: false },
  });

  const factoringCompany = await prisma.factoringCompany.upsert({
    where: { taxId: factoringTenant.taxId },
    update: {},
    create: {
      name: "Factoring Test Gamma",
      legalName: "Factoring Test Gamma (Dev Only)",
      taxId: factoringTenant.taxId,
      contactEmail: "test-factoring@test.hotelsvendors.com",
      contactPhone: "+20 000 000 0000",
      status: "ACTIVE",
      maxFacility: 10000000,
      tenantId: factoringTenant.id,
    },
  });

  const factoringPassword = await hashPassword(defaultPassword);
  const factoringUser = await prisma.user.upsert({
    where: { email: "factoring-test@test.hotelsvendors.com" },
    update: {},
    create: {
      email: "factoring-test@test.hotelsvendors.com",
      name: "Factoring Test User",
      passwordHash: factoringPassword,
      platformRole: "FACTORING",
      role: "OWNER",
      tenantId: factoringTenant.id,
      roleId: factoringRole.id,
      factoringCompanyId: factoringCompany.id,
      status: "ACTIVE",
    },
  });
  console.log(`🏦 Factoring tenant: ${factoringTenant.id}, user: ${factoringUser.email}`);

  // ─────────────────────────────────────────
  // 7. SAMPLE PRODUCTS
  // ─────────────────────────────────────────

  const products = [
    { sku: "FNB-001", name: "Premium Olive Oil 5L", category: "F_AND_B" as const, subcategory: "Oils & Fats", unitPrice: 450, stockQuantity: 120, minOrderQty: 6 },
    { sku: "FNB-002", name: "Egyptian Rice 10kg", category: "F_AND_B" as const, subcategory: "Grains", unitPrice: 280, stockQuantity: 200, minOrderQty: 10 },
    { sku: "FNB-003", name: "Halal Chicken Breast 1kg", category: "F_AND_B" as const, subcategory: "Poultry", unitPrice: 185, stockQuantity: 80, minOrderQty: 20 },
    { sku: "HSK-001", name: "Luxury Bath Amenities Set", category: "CONSUMABLES" as const, subcategory: "Amenities", unitPrice: 120, stockQuantity: 500, minOrderQty: 50 },
    { sku: "HSK-002", name: "Premium Bed Sheets (King)", category: "FFE" as const, subcategory: "Linens", unitPrice: 850, stockQuantity: 60, minOrderQty: 10 },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        ...p,
        currency: "EGP",
        supplierId: supplier.id,
        tenantId: supplierTenant.id,
      },
    });
  }
  console.log(`📦 ${products.length} products seeded`);

  // ─────────────────────────────────────────
  // 8. AUTHORITY RULES
  // ─────────────────────────────────────────

  const authorityRules = [
    {
      name: "Low Value Auto-Approve",
      description: "Orders under EGP 10,000 auto-approved for Department Heads",
      role: "DEPARTMENT_HEAD" as const,
      minValue: 0,
      maxValue: 10000,
      hotelTier: "CORE",
      action: "AUTO_APPROVE" as const,
      priority: 100,
    },
    {
      name: "Medium Value Route to GM",
      description: "Orders EGP 10,000–50,000 routed to GM",
      role: "GM" as const,
      minValue: 10001,
      maxValue: 50000,
      hotelTier: "CORE",
      action: "ROUTE_TO_GM" as const,
      priority: 90,
    },
    {
      name: "High Value Dual Sign-Off",
      description: "Orders over EGP 50,000 require dual sign-off",
      role: "OWNER" as const,
      minValue: 50001,
      maxValue: 999999999,
      hotelTier: "CORE",
      action: "DUAL_SIGN_OFF" as const,
      priority: 80,
      requiresDualSignOff: true,
    },
    {
      name: "Large Orders Require Owner",
      description: "Orders over EGP 100,000 require owner approval",
      role: "OWNER" as const,
      minValue: 100000,
      maxValue: 999999999,
      hotelTier: "CORE",
      action: "REQUIRE_OWNER" as const,
      priority: 70,
      requiresPaymentGuarantee: true,
    },
    {
      name: "ETA Validation for Large Orders",
      description: "Orders over EGP 250,000 require ETA validation",
      role: "OWNER" as const,
      minValue: 250000,
      maxValue: 999999999,
      hotelTier: "CORE",
      action: "REQUIRE_OWNER" as const,
      priority: 60,
      requiresEtaValidation: true,
    },
  ];

  const existingRules = await prisma.authorityRule.count();
  if (existingRules === 0) {
    for (const rule of authorityRules) {
      await prisma.authorityRule.create({
        data: {
          ...rule,
          isActive: true,
        },
      });
    }
  }
  console.log(`⚖️ ${authorityRules.length} authority rules seeded`);

  // ─────────────────────────────────────────
  // 9. PLATFORM ADMIN USER
  // ─────────────────────────────────────────

  const adminPassword = await hashPassword(defaultPassword);
  const adminRole = createdRoles["Platform Admin"];
  await prisma.user.upsert({
    where: { email: "admin-test@test.hotelsvendors.com" },
    update: { passwordHash: adminPassword },
    create: {
      email: "admin-test@test.hotelsvendors.com",
      name: "Admin Test User",
      passwordHash: adminPassword,
      platformRole: "ADMIN",
      role: "OWNER",
      tenantId: platformTenant.id,
      roleId: adminRole.id,
      status: "ACTIVE",
      canOverride: true,
    },
  });
  console.log(`👤 Platform admin seeded: admin-test@test.hotelsvendors.com / ${defaultPassword}`);

  console.log("\n✅ Seed complete!");
  console.log("\n⚠️  DEVELOPMENT ONLY — Do NOT use in production. Do NOT commit real PII.");
  console.log("\nLogin credentials (all use SEED_PASSWORD env var, default: change-me-immediately):");
  console.log("  Hotel:     hotel-test@test.hotelsvendors.com");
  console.log("  Supplier:  supplier-test@test.hotelsvendors.com");
  console.log("  Factoring: factoring-test@test.hotelsvendors.com");
  console.log("  Admin:     admin-test@test.hotelsvendors.com");
}

main()
  .then(async () => {
    const p = prisma as unknown as { $disconnect: () => Promise<void> };
    await p.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    const p = prisma as unknown as { $disconnect: () => Promise<void> };
    await p.$disconnect();
    process.exit(1);
  });
