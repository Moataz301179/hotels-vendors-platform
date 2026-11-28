import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/auth";

async function main() {
  const password = await hashPassword("TestPass123!");
  const platform = await prisma.tenant.findUnique({ where: { slug: "platform" } });
  if (!platform) throw new Error("platform tenant missing");
  const roles = await prisma.role.findMany({ where: { tenantId: platform.id } });
  const byName = Object.fromEntries(roles.map(r => [r.name, r]));
  const mk = async (email:string,name:string,platformRole:any,roleName:string,tenantSlug:string,tenantType:any,extra:any={}) => {
    const tenant = await prisma.tenant.upsert({ where:{slug:tenantSlug}, update:{}, create:{name:`${name} Tenant`, slug:tenantSlug, type:tenantType, status:'ACTIVE'} });
    const role = byName[roleName] || roles[0];
    const user = await prisma.user.upsert({
      where:{email},
      update:{platformRole, tenantId:tenant.id, roleId:role.id, status:'ACTIVE', clerkUserId:`dev_${email.replace(/[^a-z0-9]/gi,'_')}`},
      create:{email,name,platformRole,tenantId:tenant.id,roleId:role.id,status:'ACTIVE',clerkUserId:`dev_${email.replace(/[^a-z0-9]/gi,'_')}`,passwordHash:password, ...extra},
    });
    return { user, tenant };
  };

  const hotel = await mk('hotel.test@local.hv','Hotel Tester','HOTEL','Hotel Manager','dev-hotel-tenant','HOTEL_GROUP');
  await prisma.hotel.upsert({ where:{taxId:'DEV-HOTEL-001'}, update:{tenantId:hotel.tenant.id}, create:{name:'Dev Hotel',legalName:'Dev Hotel LLC',taxId:'DEV-HOTEL-001',city:'Cairo',governorate:'Cairo',email:'hotel.test@local.hv',tenantId:hotel.tenant.id} });
  const supplier = await mk('supplier.test@local.hv','Supplier Tester','SUPPLIER','Supplier Manager','dev-supplier-tenant','SUPPLIER');
  await prisma.supplier.upsert({ where:{taxId:'DEV-SUP-001'}, update:{tenantId:supplier.tenant.id}, create:{name:'Dev Supplier',legalName:'Dev Supplier LLC',taxId:'DEV-SUP-001',city:'Cairo',governorate:'Cairo',email:'supplier.test@local.hv',tenantId:supplier.tenant.id,status:'ACTIVE',isVerified:true} });
  const carrier = await mk('carrier.test@local.hv','Carrier Tester','SHIPPING','Logistics Coordinator','dev-carrier-tenant','SHIPPING_PROVIDER');
  await prisma.carrierProfile.upsert({ where:{id:'dev-carrier-profile'}, update:{tenantId:carrier.tenant.id}, create:{id:'dev-carrier-profile',tenantId:carrier.tenant.id,companyName:'Dev Carrier',contactEmail:'carrier.test@local.hv',status:'VERIFIED'} as any }).catch(async()=>{
    // fallback if model shape differs
    await prisma.carrierProfile.create({ data:{tenantId:carrier.tenant.id,companyName:'Dev Carrier',contactEmail:'carrier.test@local.hv',status:'VERIFIED'} as any }).catch(()=>null);
  });
  const admin = await mk('admin.test@local.hv','Admin Tester','ADMIN','Platform Admin','platform','PLATFORM');

  // make sure users have hotelId/supplierId where needed
  const h = await prisma.hotel.findFirst({ where:{tenantId:hotel.tenant.id} });
  if (h) await prisma.user.update({ where:{id:hotel.user.id}, data:{hotelId:h.id} });
  const s = await prisma.supplier.findFirst({ where:{tenantId:supplier.tenant.id} });
  if (s) await prisma.user.update({ where:{id:supplier.user.id}, data:{supplierId:s.id} });

  console.log('ok', {hotel:hotel.user.email,supplier:supplier.user.email,carrier:carrier.user.email,admin:admin.user.email});
}
main().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1);});
