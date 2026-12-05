/**
 * Staging seed: the smallest set of records that lets a hotel, a supplier and
 * a funder carry a transaction end to end.
 *
 * Run against an EMPTY database:
 *   npx tsx prisma/seed-hvtest.ts
 *
 * What it creates:
 *   - platform tenant, permission codes, default roles (platform configuration)
 *   - one hotel tenant and hotel
 *   - one supplier tenant and supplier
 *   - one factoring company with its licence record
 *   - the supplier's catalogue
 *
 * What it does NOT create: user accounts. People sign up themselves and the
 * onboarding flow creates their users, approval policy and roles.
 *
 * Idempotent: every record is upserted on its natural key.
 */

import { prisma } from "../lib/prisma";
import { seedRbac } from "./rbac";

const HOTEL = {
  tenantSlug: "nile-crest-hotel",
  tenantName: "Nile Crest Hotel",
  name: "Nile Crest Hotel",
  legalName: "Nile Crest Hotels Company",
  taxId: "214-573-908",
  commercialReg: "1184627",
  address: "14 Sharia Brazil, Zamalek",
  city: "Cairo",
  governorate: "Cairo",
  phone: "+20 2 2735 4410",
  email: "procurement@nilecrest.hotelsvendors.com",
  starRating: 5,
  roomCount: 180,
};

const SUPPLIER = {
  tenantSlug: "delta-provisions",
  tenantName: "Delta Provisions",
  name: "Delta Provisions",
  legalName: "Delta Provisions for Food Trading",
  taxId: "337-482-115",
  commercialReg: "2048851",
  address: "Plot 22, Second Industrial Zone, 6th of October City",
  city: "6th of October City",
  governorate: "Giza",
  phone: "+20 2 3820 6614",
  email: "orders@deltaprovisions.hotelsvendors.com",
};

const FUNDER = {
  tenantSlug: "nile-capital-factoring",
  tenantName: "Nile Capital Factoring",
  name: "Nile Capital Factoring",
  legalName: "Nile Capital Factoring Company",
  taxId: "428-619-773",
  contactEmail: "operations@nilecapital.hotelsvendors.com",
  contactPhone: "+20 2 2461 9080",
  maxFacility: 20000000,
  licence: {
    fraLegalNameAr: "نايل كابيتال للتخصيم",
    fraLegalNameEn: "Nile Capital Factoring",
    fraLicenceNumber: 118,
    fraLicensedActivity: "Factoring",
    fraLicenceDate: new Date("2019-04-15T00:00:00.000Z"),
    fraDecisionNumber: "44",
    fraDecisionYear: 2019,
    hvVerifiedBy: "HotelsVendors compliance",
    hvVerifiedOn: new Date("2026-11-05T00:00:00.000Z"),
    hvRecheckDue: new Date("2027-11-05T00:00:00.000Z"),
  },
};

const CATALOGUE = [
  { sku: "DP-FB-1101", name: "Extra Virgin Olive Oil 5 L", category: "F_AND_B", subcategory: "Oils & Fats", unitPrice: 520, stockQuantity: 80, minOrderQty: 4, unitOfMeasure: "bottle", leadTimeDays: 3 },
  { sku: "DP-FB-1102", name: "Egyptian White Rice 10 kg", category: "F_AND_B", subcategory: "Grains", unitPrice: 295, stockQuantity: 200, minOrderQty: 10, unitOfMeasure: "bag", leadTimeDays: 3 },
  { sku: "DP-FB-1103", name: "Tomato Paste 2.5 kg", category: "F_AND_B", subcategory: "Pantry", unitPrice: 148, stockQuantity: 150, minOrderQty: 12, unitOfMeasure: "can", leadTimeDays: 4 },
  { sku: "DP-HK-2101", name: "Bath Amenity Set", category: "CONSUMABLES", subcategory: "Amenities", unitPrice: 132, stockQuantity: 400, minOrderQty: 50, unitOfMeasure: "set", leadTimeDays: 5 },
  { sku: "DP-HK-2102", name: "Hand Towel 50 x 90 cm", category: "CONSUMABLES", subcategory: "Linen", unitPrice: 96, stockQuantity: 240, minOrderQty: 24, unitOfMeasure: "piece", leadTimeDays: 5 },
  { sku: "DP-FF-3101", name: "King Bed Sheet Set", category: "FFE", subcategory: "Linen", unitPrice: 890, stockQuantity: 60, minOrderQty: 10, unitOfMeasure: "set", leadTimeDays: 7 },
] as const;

async function main() {
  const { platformTenant } = await seedRbac(prisma as never);
  console.log(`platform tenant ${platformTenant.id}`);

  const hotelTenant = await prisma.tenant.upsert({
    where: { slug: HOTEL.tenantSlug },
    update: {},
    create: { name: HOTEL.tenantName, slug: HOTEL.tenantSlug, type: "HOTEL_GROUP", status: "ACTIVE", taxId: HOTEL.taxId },
  });
  const hotel = await prisma.hotel.upsert({
    where: { taxId: HOTEL.taxId },
    update: {},
    create: {
      name: HOTEL.name,
      legalName: HOTEL.legalName,
      taxId: HOTEL.taxId,
      commercialReg: HOTEL.commercialReg,
      address: HOTEL.address,
      city: HOTEL.city,
      governorate: HOTEL.governorate,
      phone: HOTEL.phone,
      email: HOTEL.email,
      starRating: HOTEL.starRating,
      roomCount: HOTEL.roomCount,
      tier: "CORE",
      tenantId: hotelTenant.id,
    },
  });
  console.log(`hotel ${hotel.name} ${hotel.id}`);

  const supplierTenant = await prisma.tenant.upsert({
    where: { slug: SUPPLIER.tenantSlug },
    update: {},
    create: { name: SUPPLIER.tenantName, slug: SUPPLIER.tenantSlug, type: "SUPPLIER", status: "ACTIVE", taxId: SUPPLIER.taxId },
  });
  const supplier = await prisma.supplier.upsert({
    where: { taxId: SUPPLIER.taxId },
    update: {},
    create: {
      name: SUPPLIER.name,
      legalName: SUPPLIER.legalName,
      taxId: SUPPLIER.taxId,
      commercialReg: SUPPLIER.commercialReg,
      address: SUPPLIER.address,
      city: SUPPLIER.city,
      governorate: SUPPLIER.governorate,
      phone: SUPPLIER.phone,
      email: SUPPLIER.email,
      tenantId: supplierTenant.id,
    },
  });
  console.log(`supplier ${supplier.name} ${supplier.id}`);

  const funderTenant = await prisma.tenant.upsert({
    where: { slug: FUNDER.tenantSlug },
    update: {},
    create: { name: FUNDER.tenantName, slug: FUNDER.tenantSlug, type: "FACTORING_COMPANY", status: "ACTIVE", taxId: FUNDER.taxId },
  });
  const funder = await prisma.factoringCompany.upsert({
    where: { taxId: FUNDER.taxId },
    update: {},
    create: {
      name: FUNDER.name,
      legalName: FUNDER.legalName,
      taxId: FUNDER.taxId,
      contactEmail: FUNDER.contactEmail,
      contactPhone: FUNDER.contactPhone,
      status: "ACTIVE",
      maxFacility: FUNDER.maxFacility,
      tenantId: funderTenant.id,
    },
  });
  await prisma.funderNetworkLicence.upsert({
    where: { funderId: funder.id },
    update: {},
    create: { funderId: funder.id, ...FUNDER.licence, hvStatus: "VERIFIED" },
  });
  console.log(`funder ${funder.name} ${funder.id}`);

  for (const p of CATALOGUE) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        name: p.name,
        category: p.category,
        subcategory: p.subcategory,
        unitPrice: p.unitPrice,
        stockQuantity: p.stockQuantity,
        minOrderQty: p.minOrderQty,
        unitOfMeasure: p.unitOfMeasure,
        leadTimeDays: p.leadTimeDays,
        currency: "EGP",
        status: "ACTIVE",
        source: "MANUAL",
        supplierId: supplier.id,
        tenantId: supplierTenant.id,
      },
    });
  }
  console.log(`catalogue ${CATALOGUE.length} products`);

  console.log("seed complete");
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
