import { describe,it,expect,vi } from 'vitest';
import { randomUUID } from 'node:crypto';
const session=vi.hoisted(()=>({id:'',email:''}));
vi.mock('@clerk/nextjs/server',()=>({auth:async()=>({userId:session.id}),currentUser:async()=>({primaryEmailAddressId:'primary',emailAddresses:[{id:'primary',emailAddress:session.email,verification:{status:'verified'}}]})}));
vi.mock('@/lib/orders/notify',()=>({notifyOrderTransition:vi.fn()}));
vi.mock('@/lib/procurement/release-outbox',()=>({dispatchReleaseIntent:vi.fn(),persistReleaseIntent:vi.fn(async()=>({id:'release-intent-test'}))}));
import {prisma} from '@/lib/prisma';
import {POST as provision,GET as listAccounts} from '@/app/api/v2/admin/funder-accounts/route';
import {PATCH as reviewRegistration} from '@/app/api/v2/admin/pending-users/route';
import {PATCH as decideAssignment} from '@/app/api/v2/funding/order-assignment/route';
import {getActor} from '@/lib/v2-auth';

const url=new URL(process.env.DATABASE_URL||'http://invalid');
if(process.env.HV_RUN_DB_INTEGRATION!=='1'||!['127.0.0.1','localhost'].includes(url.hostname)||!url.pathname.includes('scratch'))throw Error('Local scratch database required');
const req=(body:unknown,method='POST')=>new Request('http://localhost/api/test',{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)});

describe('funder console account provisioning (real database, simulated Clerk identity)',()=>{
 it('provisions a test funder account, refuses a non-admin and an existing identity, and lets the funder accept an assignment',async()=>{
  const suffix=randomUUID();
  const platformTenant=await prisma.tenant.create({data:{name:'Sample platform review',slug:`platform-${suffix}`,type:'PLATFORM'}});
  const platformRole=await prisma.role.create({data:{tenantId:platformTenant.id,name:'ADMIN_USER',isGlobal:false}});
  const admin=await prisma.user.create({data:{tenantId:platformTenant.id,roleId:platformRole.id,email:`admin-${suffix}@example.test`,name:'Sample reviewer',platformRole:'ADMIN',clerkUserId:`admin-${suffix}`,status:'ACTIVE'}});
  const hotelTenant=await prisma.tenant.create({data:{name:'Sample hotel group',slug:`hotel-${suffix}`,type:'HOTEL_GROUP'}});
  const hotelRole=await prisma.role.create({data:{tenantId:hotelTenant.id,name:'HOTEL_USER',isGlobal:false}});
  const hotelUser=await prisma.user.create({data:{tenantId:hotelTenant.id,roleId:hotelRole.id,email:`hotel-${suffix}@example.test`,name:'Sample hotel user',platformRole:'HOTEL',clerkUserId:`hotel-${suffix}`,status:'ACTIVE'}});

  // 1. A non-administrator cannot provision a funder account.
  session.id=hotelUser.clerkUserId!;session.email=hotelUser.email;
  expect((await provision(req({email:`funder-${suffix}@example.test`,name:'Sample funder person',companyName:'TEST - Sample factoring',taxId:`test-${suffix}`}))).status).toBe(403);

  // 2. The administrator creates a test funder company and its first account.
  session.id=admin.clerkUserId!;session.email=admin.email;
  const created=await provision(req({email:`funder-${suffix}@example.test`,name:'Sample funder person',companyName:'TEST - Sample factoring',taxId:`test-${suffix}`}));
  expect(created.status).toBe(201);
  const {account,factoringCompany}=await created.json();
  const funderUser=await prisma.user.findUniqueOrThrow({where:{id:account.id},include:{assignedRole:true}});
  expect(funderUser.platformRole).toBe('FACTORING');
  expect(funderUser.factoringCompanyId).toBe(factoringCompany.id);
  expect(funderUser.status).toBe('PENDING_VERIFICATION');
  expect(funderUser.clerkUserId).toBeNull();
  expect(funderUser.assignedRole.name).toBe('FACTORING_USER');
  const company=await prisma.factoringCompany.findUniqueOrThrow({where:{id:factoringCompany.id},include:{tenant:true}});
  expect(company.tenant.type).toBe('FACTORING_COMPANY');
  expect(funderUser.tenantId).toBe(company.tenantId);
  expect(await prisma.rolePermission.count({where:{roleId:funderUser.roleId,permission:{code:'order:read'}}})).toBe(1);
  expect(await prisma.auditLog.count({where:{entityId:funderUser.id}})).toBeGreaterThan(0);
  // Provisioning writes no licence evidence, so the funder is not selectable yet.
  expect(await prisma.funderNetworkLicence.count({where:{funderId:factoringCompany.id}})).toBe(0);
  expect((await (await listAccounts()).json()).accounts.length).toBeGreaterThan(0);

  // 3. An existing hotel identity is never repurposed into a funder console.
  expect((await provision(req({email:hotelUser.email,name:'Sample funder person',companyName:'TEST - Other factoring',taxId:`other-${suffix}`}))).status).toBe(409);
  expect((await prisma.user.findUniqueOrThrow({where:{id:hotelUser.id}})).platformRole).toBe('HOTEL');

  // 4. The funder signs in, is approved, and can then act as a funder.
  session.id=`clerk-${suffix}`;session.email=funderUser.email;
  expect(await getActor()).toBeNull();
  session.id=admin.clerkUserId!;session.email=admin.email;
  expect((await reviewRegistration(req({userId:funderUser.id,decision:'APPROVE',taxVerification:'PENDING',reviewNote:'Scratch test funder approval'}))).status).toBe(200);
  session.id=`clerk-${suffix}`;session.email=funderUser.email;
  const funderActor=await getActor();
  expect(funderActor?.platformRole).toBe('FACTORING');
  expect(funderActor?.clerkUserId).toBe(`clerk-${suffix}`);

  // 5. The funder accepts an assignment and the order leaves SUPPLIER_ACCEPTED.
  const supplier=await prisma.supplier.create({data:{ commercialReg: 'CR-INT',tenantId:hotelTenant.id,name:'Sample supplier',city:'Cairo',governorate:'Cairo',taxId:`supplier-${suffix}`,email:`supplier-${suffix}@example.test`}});
  const hotel=await prisma.hotel.create({data:{ commercialReg: 'CR-INT',tenantId:hotelTenant.id,name:'Sample hotel',taxId:`hotel-tax-${suffix}`,city:'Cairo',governorate:'Cairo'}});
  await prisma.creditLine.create({data:{tenantId:hotelTenant.id,hotelId:hotel.id,limit:1_000_000,used:0,status:'ACTIVE',validFrom:new Date(),validTo:new Date(Date.now()+365*86_400_000)}});
  const order=await prisma.order.create({data:{tenantId:hotelTenant.id,hotelId:hotel.id,supplierId:supplier.id,requesterId:hotelUser.id,orderNumber:`SAMPLE-${suffix}`,status:'SUPPLIER_ACCEPTED',supplierAcceptedAt:new Date(),total:550}});
  const assignment=await prisma.orderFunderAssignment.create({data:{orderId:order.id,tenantId:hotelTenant.id,factoringCompanyId:factoringCompany.id,selectedById:hotelUser.id}});
  expect((await decideAssignment(req({assignmentId:assignment.id,decision:'ACCEPT',reference:'TEST-FND-0001'},'PATCH'))).status).toBe(200);
  const confirmed=await prisma.order.findUniqueOrThrow({where:{id:order.id}});
  expect(confirmed.status).toBe('CONFIRMED');
  expect(confirmed.paymentGuaranteed).toBe(true);
  expect(confirmed.paymentGuaranteeReference).toBe('TEST-FND-0001');
  console.log('PASS: admin provisions a test funder account; non-admin and existing identities refused; the funder signs in, is approved, accepts an assignment, and the order leaves SUPPLIER_ACCEPTED.');
 });
});
