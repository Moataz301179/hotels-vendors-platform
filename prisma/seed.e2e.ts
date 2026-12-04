/**
 * Isolated E2E/dev fixture seed. Does not touch production.
 * Run: npx tsx prisma/seed.e2e.ts
 */
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/auth";

async function main() {
  const passwordHash = await hashPassword("E2eTest!12345");
  const roles = ["Hotel Manager","Supplier Manager","Factoring Agent","Logistics Coordinator","Platform Admin"];
  const roleMap: Record<string,string> = {};
  for (const name of roles) {
    const r = await prisma.role.findFirst({ where: { name } });
    if (r) roleMap[name]=r.id;
  }

  const mkTenant = async (slug:string,name:string,type:"HOTEL_GROUP"|"SUPPLIER"|"LOGISTICS"|"FACTORING"|"PLATFORM") => prisma.tenant.upsert({ where:{slug}, update:{name,type,status:"ACTIVE"}, create:{name,slug,type,status:"ACTIVE"} });
  const hotelTenant = await mkTenant("e2e-hotel","E2E Hotel Tenant","HOTEL_GROUP");
  const supplierTenant = await mkTenant("e2e-supplier","E2E Supplier Tenant","SUPPLIER");
  const shippingTenant = await mkTenant("e2e-shipping","E2E Shipping Tenant","LOGISTICS");
  const factoringTenant = await mkTenant("e2e-factoring","E2E Factoring Tenant","FACTORING");
  const adminTenant = await mkTenant("e2e-admin","E2E Admin Tenant","PLATFORM");

  const users = [
    { email:"hotel.e2e@hotelsvendors.test", name:"E2E Hotel", tenantId:hotelTenant.id, roleId:roleMap["Hotel Manager"], platformRole:"HOTEL" as const },
    { email:"supplier.e2e@hotelsvendors.test", name:"E2E Supplier", tenantId:supplierTenant.id, roleId:roleMap["Supplier Manager"], platformRole:"SUPPLIER" as const },
    { email:"shipping.e2e@hotelsvendors.test", name:"E2E Shipping", tenantId:shippingTenant.id, roleId:roleMap["Logistics Coordinator"], platformRole:"SHIPPING" as const },
    { email:"factoring.e2e@hotelsvendors.test", name:"E2E Factoring", tenantId:factoringTenant.id, roleId:roleMap["Factoring Agent"], platformRole:"FACTORING" as const },
    { email:"admin.e2e@hotelsvendors.test", name:"E2E Admin", tenantId:adminTenant.id, roleId:roleMap["Platform Admin"], platformRole:"ADMIN" as const },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where:{ email:u.email },
      update:{ ...u, passwordHash, status:"ACTIVE", accountType:"BUSINESS", emailVerifiedAt:new Date() },
      create:{ ...u, passwordHash, status:"ACTIVE", accountType:"BUSINESS", emailVerifiedAt:new Date() },
    });
  }
  console.log("E2E fixtures seeded");
}

main().catch((e)=>{ console.error(e); process.exit(1); }).finally(()=>prisma.$disconnect());
