import { describe,it,expect,vi } from 'vitest';
import { randomUUID } from 'node:crypto';
const session=vi.hoisted(()=>({id:'',email:''}));
vi.mock('@clerk/nextjs/server',()=>({auth:async()=>({userId:session.id}),currentUser:async()=>({primaryEmailAddressId:'primary',emailAddresses:[{id:'primary',emailAddress:session.email,verification:{status:'verified'}}]})}));
vi.mock('@/lib/orders/notify',()=>({notifyOrderTransition:vi.fn()}));
import {prisma} from '@/lib/prisma';
import {POST as onboard, GET as onboardingState} from '@/app/api/v2/onboarding/route';
import {PATCH as verifyTax} from '@/app/api/v2/admin/tax-verification/route';
import {POST as completeProfile} from '@/app/api/v2/profile/completion/route';
import {PATCH as approve} from '@/app/api/v2/orders/route';
import {POST as selectFunder} from '@/app/api/v2/funding/order-assignment/route';
import {getActor} from '@/lib/v2-auth';

const url=new URL(process.env.DATABASE_URL||'http://invalid');
if(process.env.HV_RUN_DB_INTEGRATION!=='1'||!['127.0.0.1','localhost'].includes(url.hostname)||!url.pathname.includes('scratch'))throw Error('Local scratch database required');
const req=(body:unknown)=>new Request('http://localhost/api/test',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});

describe('new hotel owner approval and readiness (real database, simulated Clerk identity)',()=>{
 it('denies the unverified owner, permits the verified first approval, and gates funder selection',async()=>{
  const suffix=randomUUID();
  const tenant=await prisma.tenant.create({data:{name:'Sample new hotel',slug:`owner-test-${suffix}`,type:'HOTEL_GROUP'}});
  const role=await prisma.role.create({data:{tenantId:tenant.id,name:'HOTEL_USER',isGlobal:false}});
  const creator=await prisma.user.create({data:{tenantId:tenant.id,roleId:role.id,email:`owner-${suffix}@example.test`,name:'Sample hotel owner',platformRole:'HOTEL',clerkUserId:`owner-${suffix}`,status:'PENDING_VERIFICATION'}});
  session.id=creator.clerkUserId!;session.email=creator.email;
  const response=await onboard(req({name:'Sample new hotel',taxId:`sample-${suffix}`,city:'Cairo',governorate:'Cairo'}));
  expect(response.status).toBe(201);
  const {resource}=await response.json();
  const owner=await prisma.user.findUniqueOrThrow({where:{id:creator.id}});
  // Hybrid policy: verified-email hotel registration activates basic non-financial access
  // and creates the first property; tax verification and profile completion stay separate.
  expect(owner.role).toBe('OWNER');expect(owner.status).toBe('ACTIVE');
  expect(owner.hotelId).toBe(resource.id);
  expect(resource).toMatchObject({name:'Sample new hotel'});
  expect(await prisma.property.count({where:{tenantId:tenant.id,hotelId:resource.id}})).toBe(1);
  expect(await prisma.funderReadinessCheck.count({where:{tenantId:tenant.id}})).toBe(0);
  expect((await getActor())?.id).toBe(owner.id);
  const policy=await prisma.procurementApprovalPolicy.findFirstOrThrow({where:{tenantId:tenant.id}});
  expect(policy.primaryApproverId).toBe(owner.id);expect(policy.maxAmount).toBeNull();
  const supplier=await prisma.supplier.create({data:{tenantId:tenant.id,name:'Sample supplier',city:'Cairo',governorate:'Cairo',taxId:`supplier-${suffix}`,email:`supplier-${suffix}@example.test`}});
  const order=await prisma.order.create({data:{tenantId:tenant.id,hotelId:resource.id,supplierId:supplier.id,requesterId:owner.id,orderNumber:`SAMPLE-${suffix}`,status:'PENDING_APPROVAL',total:550,procurementApprovalPolicyId:policy.id,approvalPolicySnapshot:{requiredApproverIds:[owner.id]}}});
  // Basic access is active, but financial work (order approval) is blocked until tax verification.
  const beforeTax=await approve(req({id:order.id,status:'APPROVED'}));
  expect(beforeTax.status).toBe(403);
  expect((await prisma.order.findUniqueOrThrow({where:{id:order.id}})).status).toBe('PENDING_APPROVAL');
  const admin=await prisma.user.create({data:{tenantId:tenant.id,roleId:role.id,email:`admin-${suffix}@example.test`,name:'Sample reviewer',platformRole:'ADMIN',clerkUserId:`admin-${suffix}`,status:'ACTIVE'}});
  session.id=admin.clerkUserId!;session.email=admin.email;
  // Account approval and tax verification are separate admin decisions.
  expect((await verifyTax(req({userId:owner.id,taxVerification:'VERIFY',reviewNote:'Scratch test tax identity verification'}))).status).toBe(200);
  expect((await prisma.tenant.findUniqueOrThrow({where:{id:tenant.id}})).verificationStatus).toBe('VERIFIED');
  session.id=owner.clerkUserId!;session.email=owner.email;
  // Verified tax state alone is not enough: the post-approval profile identifiers are still missing.
  const beforeProfile=await approve(req({id:order.id,status:'APPROVED'}));
  expect(beforeProfile.status).toBe(403);
  expect((await beforeProfile.json()).error).toBe('PROFILE_IDENTIFIERS_REQUIRED');
  expect((await completeProfile(req({commercialReg:`CR-${suffix}`}))).status).toBe(200);
  expect((await prisma.hotel.findUniqueOrThrow({where:{id:resource.id}})).commercialReg).toBe(`CR-${suffix}`);
  expect((await approve(req({id:order.id,status:'APPROVED'}))).status).toBe(200);
  expect((await prisma.order.findUniqueOrThrow({where:{id:order.id}})).status).toBe('APPROVED');
  expect(await prisma.orderApproval.count({where:{orderId:order.id,approverId:owner.id}})).toBe(1);
  await prisma.order.update({where:{id:order.id},data:{status:'SUPPLIER_ACCEPTED',supplierAcceptedAt:new Date()}});
  const funder=await prisma.factoringCompany.create({data:{tenantId:tenant.id,name:'Sample funder',taxId:`funder-${suffix}`,status:'ACTIVE',networkLicence:{create:{fraLegalNameAr:'جهة تمويل تجريبية',fraLicenceNumber:1,fraLicensedActivity:'FACTORING',fraLicenceDate:new Date('2020-01-01'),fraSourceUrl:'https://fra.gov.eg/sample-test-only',hvStatus:'VERIFIED',hvVerifiedBy:admin.id,hvVerifiedOn:new Date(),hvRecheckDue:new Date(Date.now()+86400000)}}}});
  expect((await selectFunder(req({orderId:order.id,funderId:funder.id}))).status).toBe(409);
  expect(await prisma.orderFunderAssignment.count({where:{orderId:order.id}})).toBe(0);
  const readiness=await prisma.funderReadinessCheck.create({data:{tenantId:tenant.id,userId:owner.id,platformRole:'HOTEL',route:'PURCHASE_FINANCING',egyptianBusiness:false,etaEnrolled:false,verdict:'NOT_YET'}});
  expect((await selectFunder(req({orderId:order.id,funderId:funder.id}))).status).toBe(409);
  await prisma.funderReadinessCheck.update({where:{id:readiness.id},data:{egyptianBusiness:true,etaEnrolled:true,verdict:'READY_TO_APPLY'}});
  expect((await selectFunder(req({orderId:order.id,funderId:funder.id}))).status).toBe(201);
  expect(await prisma.orderFunderAssignment.count({where:{orderId:order.id}})).toBe(1);
  console.log('PASS: hybrid activation with first property; unverified tax and missing commercial registration each deny approval; verified tax + commercial registration permit approval; incomplete readiness denies funding; complete readiness permits assignment.');
 });
});
