import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';

function assertLocalDb(url: string | undefined) {
  if (!url) throw new Error('DATABASE_URL_REQUIRED');
  const u = new URL(url);
  const host = u.hostname;
  if (!['localhost','127.0.0.1','::1'].includes(host)) {
    throw new Error(`REFUSING_NON_LOCAL_DB:${host}`);
  }
}

async function main() {
  assertLocalDb(process.env.DATABASE_URL);
  const prisma = new PrismaClient();
  await prisma.$connect();
  try {
    // Minimal demo seed for OC proof. Marked demo via names/slugs/metadata where available.
    const now = new Date();
    const hotelTenant = await prisma.tenant.upsert({ where: { slug: 'oc-demo-hotel' }, update: { name: 'OC Demo Hotel Group' }, create: { id: 'oc-demo-hotel-tenant', name: 'OC Demo Hotel Group', slug: 'oc-demo-hotel', type: 'HOTEL_GROUP' } });
    const supplierTenant = await prisma.tenant.upsert({ where: { slug: 'oc-demo-supplier' }, update: { name: 'OC Demo Supplier' }, create: { id: 'oc-demo-supplier-tenant', name: 'OC Demo Supplier', slug: 'oc-demo-supplier', type: 'SUPPLIER' } });
    const carrierTenant = await prisma.tenant.upsert({ where: { slug: 'oc-demo-carrier' }, update: { name: 'OC Demo Carrier' }, create: { id: 'oc-demo-carrier-tenant', name: 'OC Demo Carrier', slug: 'oc-demo-carrier', type: 'SHIPPING_PROVIDER' } });

    const roleHotel = await prisma.role.upsert({ where: { tenantId_name: { tenantId: hotelTenant.id, name: 'HOTEL_USER' } }, update: {}, create: { id: 'oc-demo-role-hotel', tenantId: hotelTenant.id, name: 'HOTEL_USER' } });
    const roleSupplier = await prisma.role.upsert({ where: { tenantId_name: { tenantId: supplierTenant.id, name: 'SUPPLIER_USER' } }, update: {}, create: { id: 'oc-demo-role-supplier', tenantId: supplierTenant.id, name: 'SUPPLIER_USER' } });
    const roleCarrier = await prisma.role.upsert({ where: { tenantId_name: { tenantId: carrierTenant.id, name: 'SHIPPING_USER' } }, update: {}, create: { id: 'oc-demo-role-carrier', tenantId: carrierTenant.id, name: 'SHIPPING_USER' } });
    const roleAdmin = await prisma.role.upsert({ where: { tenantId_name: { tenantId: hotelTenant.id, name: 'ADMIN_USER' } }, update: {}, create: { id: 'oc-demo-role-admin', tenantId: hotelTenant.id, name: 'ADMIN_USER' } });

    const hash = createHash('sha256').update('oc-demo').digest('hex');
    const users = [
      { id: 'oc-demo-admin', tenantId: hotelTenant.id, roleId: roleAdmin.id, email: 'demo-admin@oc.local', name: 'OC Demo Admin', platformRole: 'ADMIN', role: 'OWNER', passwordHash: hash },
      { id: 'oc-demo-approver', tenantId: hotelTenant.id, roleId: roleHotel.id, email: 'demo-approver@oc.local', name: 'OC Demo Approver', platformRole: 'HOTEL', role: 'GM', passwordHash: hash },
      { id: 'oc-demo-receiving', tenantId: hotelTenant.id, roleId: roleHotel.id, email: 'demo-receiving@oc.local', name: 'OC Demo Receiving', platformRole: 'HOTEL', role: 'RECEIVING_CLERK', passwordHash: hash },
      { id: 'oc-demo-finance', tenantId: hotelTenant.id, roleId: roleHotel.id, email: 'demo-finance@oc.local', name: 'OC Demo Finance', platformRole: 'HOTEL', role: 'FINANCIAL_CONTROLLER', passwordHash: hash },
      { id: 'oc-demo-supplier', tenantId: supplierTenant.id, roleId: roleSupplier.id, email: 'demo-supplier@oc.local', name: 'OC Demo Supplier', platformRole: 'SUPPLIER', role: 'OWNER', passwordHash: hash },
      { id: 'oc-demo-carrier', tenantId: carrierTenant.id, roleId: roleCarrier.id, email: 'demo-carrier@oc.local', name: 'OC Demo Carrier', platformRole: 'SHIPPING', role: 'LOGISTICS_COORDINATOR', passwordHash: hash },
    ] as const;
    for (const u of users) {
      await prisma.user.upsert({ where: { email: u.email }, update: { ...u, status: 'ACTIVE', deletedAt: null }, create: { ...u, status: 'ACTIVE' } });
    }

    await prisma.hotel.upsert({ where: { id: 'oc-demo-hotel-1' }, update: {}, create: { id: 'oc-demo-hotel-1', tenantId: hotelTenant.id, name: 'OC Demo Hotel Cairo', taxId: 'OC-DEMO-TAX-1', city: 'Cairo', governorate: 'Cairo', isDemo: true as any } }).catch(async () => {
      await prisma.hotel.upsert({ where: { id: 'oc-demo-hotel-1' }, update: {}, create: { id: 'oc-demo-hotel-1', tenantId: hotelTenant.id, name: 'OC Demo Hotel Cairo', taxId: 'OC-DEMO-TAX-1', city: 'Cairo', governorate: 'Cairo' } });
    });
    await prisma.hotel.upsert({ where: { id: 'oc-demo-hotel-2' }, update: {}, create: { id: 'oc-demo-hotel-2', tenantId: hotelTenant.id, name: 'OC Demo Hotel Giza', taxId: 'OC-DEMO-TAX-2', city: 'Giza', governorate: 'Giza' } });
    await prisma.supplier.upsert({ where: { id: 'oc-demo-sup-1' }, update: {}, create: { id: 'oc-demo-sup-1', tenantId: supplierTenant.id, name: 'OC Demo Supplier 1', taxId: 'OC-DEMO-SUP-1', city: 'Cairo', governorate: 'Cairo', email: 's1@oc.local', phone: '+201000000001' } });
    await prisma.supplier.upsert({ where: { id: 'oc-demo-sup-2' }, update: {}, create: { id: 'oc-demo-sup-2', tenantId: supplierTenant.id, name: 'OC Demo Supplier 2', taxId: 'OC-DEMO-SUP-2', city: 'Cairo', governorate: 'Cairo', email: 's2@oc.local', phone: '+201000000002' } });
    await prisma.supplier.upsert({ where: { id: 'oc-demo-sup-3' }, update: {}, create: { id: 'oc-demo-sup-3', tenantId: supplierTenant.id, name: 'OC Demo Supplier 3', taxId: 'OC-DEMO-SUP-3', city: 'Cairo', governorate: 'Cairo', email: 's3@oc.local', phone: '+201000000003' } });
    for (let i = 1; i <= 5; i++) {
      await prisma.product.upsert({ where: { id: `oc-demo-prod-${i}` }, update: {}, create: { id: `oc-demo-prod-${i}`, tenantId: hotelTenant.id, supplierId: 'oc-demo-sup-1', name: `OC Demo Product ${i}`, sku: `OC-DEMO-SKU-${i}`, category: 'F_AND_B', unitPrice: 100 * i, currency: 'EGP', stockQuantity: 10 * i, reorderPoint: 5 } as any }).catch(async () => {
        await prisma.product.upsert({ where: { id: `oc-demo-prod-${i}` }, update: {}, create: { id: `oc-demo-prod-${i}`, tenantId: hotelTenant.id, supplierId: 'oc-demo-sup-1', name: `OC Demo Product ${i}`, sku: `OC-DEMO-SKU-${i}`, category: 'F_AND_B', unitPrice: 100 * i, currency: 'EGP' } });
      });
    }
    console.log(JSON.stringify({ ok: true, seededAt: now.toISOString(), hotelTenant: hotelTenant.id }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
