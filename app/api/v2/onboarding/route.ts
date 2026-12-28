import { NextResponse } from 'next/server';
import { ensureHotelOwnerRole } from '@/lib/auth/hotel-owner-role';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getOnboardingActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

async function loadState() {
  const u = await getOnboardingActor();
  if (!u) return null;
  const [hotel, supplier, carrier, funder, progress] = await Promise.all([
    prisma.hotel.count({ where: { tenantId: u.tenantId, deletedAt: null } }),
    prisma.supplier.count({ where: { tenantId: u.tenantId, deletedAt: null } }),
    prisma.carrierProfile.count({ where: { tenantId: u.tenantId, deletedAt: null } }),
    prisma.factoringCompany.count({ where: { tenantId: u.tenantId, status: 'ACTIVE' } }),
    prisma.onboardingProgress.findUnique({ where: { userId: u.id } }),
  ]);
  const complete = u.platformRole === 'HOTEL' ? hotel > 0 : u.platformRole === 'SUPPLIER' ? supplier > 0 : u.platformRole === 'SHIPPING' ? carrier > 0 : u.platformRole === 'FACTORING' ? funder > 0 : true;
  const readiness = u.platformRole === 'HOTEL' ? await prisma.funderReadinessCheck.findFirst({where:{tenantId:u.tenantId,platformRole:'HOTEL',route:'PURCHASE_FINANCING'},orderBy:{createdAt:'desc'},select:{verdict:true}}) : null;
  return { complete, platformRole: u.platformRole, tenantId: u.tenantId, status: u.status, pendingVerification: u.status === 'PENDING_VERIFICATION', resources: { hotel, supplier, carrier, funder }, progress, ...(u.platformRole === 'HOTEL' ? {financingReadiness:readiness?.verdict === 'READY_TO_APPLY' ? 'COMPLETE' : readiness ? 'INCOMPLETE' : 'NOT_STARTED'} : {}) };
}

export async function GET() {
  const state = await loadState();
  return state ? NextResponse.json(state) : NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
}

export async function POST(req: Request) {
  const u = await getOnboardingActor();
  if (!u) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  const parsed = z.object({
    name: z.string().trim().min(2).max(160), taxId: z.string().trim().max(80), city: z.string().trim().min(1).max(100), governorate: z.string().trim().min(1).max(100),
    address: z.string().max(300).optional(), phone: z.string().max(50).optional(),
    propertyName: z.string().trim().max(160).optional(), roomCount: z.number().int().min(1).max(20_000).optional(),
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter valid organization details and a tax ID where required' }, { status: 400 });
  const b = parsed.data;
  if (!b.name || !b.city || !b.governorate || (u.platformRole !== 'SHIPPING' && !b.taxId)) return NextResponse.json({ error: 'name, city and governorate are required; taxId is required for this actor type' }, { status: 400 });
  if (u.platformRole === 'HOTEL' && await prisma.hotel.findFirst({ where: { tenantId: u.tenantId, deletedAt: null }, select: { id: true } })) return NextResponse.json({ error: 'Your hotel profile is already connected. Refresh the page.' }, { status: 409 });
  if (u.platformRole === 'SUPPLIER' && await prisma.supplier.findFirst({ where: { tenantId: u.tenantId, deletedAt: null }, select: { id: true } })) return NextResponse.json({ error: 'Your supplier profile is already connected. Refresh the page.' }, { status: 409 });
  // An administrator-provisioned funder already belongs to its company. Submitting
  // the organisation form again would create a second company and re-point the
  // account away from the one the console and the audit entry name.
  // The pointer on the user row is the fact that matters. Checking that the company row still
  // exists let a dangling pointer, from a company deleted out from under the account, create a
  // second company; a dangling pointer needs an administrator, not a duplicate.
  if (u.platformRole === 'FACTORING' && u.factoringCompanyId) return NextResponse.json({ error: 'Your funder profile is already connected. Refresh the page.' }, { status: 409 });
  if (!['HOTEL', 'SUPPLIER', 'SHIPPING', 'FACTORING'].includes(u.platformRole)) return NextResponse.json({ error: 'Unsupported onboarding actor' }, { status: 400 });
  try {
  const result = await prisma.$transaction(async tx => {
    if (u.platformRole === 'HOTEL' || u.platformRole === 'SUPPLIER' || u.platformRole === 'FACTORING') {
      await tx.tenant.update({ where: { id: u.tenantId }, data: { name: b.name, legalName: b.name, taxId: b.taxId, verificationStatus: 'PENDING', verifiedAt: null, verifiedBy: null } });
    }
    let resource: { id: string };
    let property: { id: string } | null = null;
    if (u.platformRole === 'HOTEL') {
      // Serialize first-hotel creation so concurrent submissions cannot appoint two owners.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${u.tenantId}))`;
      if (await tx.hotel.findFirst({where:{tenantId:u.tenantId,deletedAt:null},select:{id:true}})) throw new Error('HOTEL_ALREADY_CONNECTED');
      const hotel = await tx.hotel.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, address: b.address || undefined, city: b.city, governorate: b.governorate, phone: b.phone || undefined, email: u.email } });
      // The requirement plan, sense screen and pilot close pack are property-scoped.
      // A hotel without a Property row has nowhere to record its inputs, so the
      // first property is created here in the same transaction as the hotel.
      property = await tx.property.create({ data: {
        tenantId: u.tenantId, hotelId: hotel.id, name: b.propertyName?.trim() || b.name,
        address: b.address || b.city, city: b.city, governorate: b.governorate, roomCount: b.roomCount ?? null,
      } });
      // Role, permissions and the owner assignment come from the one owner-role module, so this
      // route cannot drift from it. The hotel row is attached here; the module sets role and roleId.
      const owner = await ensureHotelOwnerRole(tx, { tenantId: u.tenantId, userId: u.id });
      // The module declines when the tenant already has an owner. Honour that: link the hotel row,
      // but do not promote a second owner over the first.
      // Hybrid activation: a verified email activates basic non-financial access as soon
      // as the organisation exists. Tax verification stays independent on the tenant.
      await tx.user.update({
        where: { id: u.id },
        data: owner.assigned ? { hotelId: hotel.id, role: 'OWNER', roleId: owner.roleId, status: 'ACTIVE' } : { hotelId: hotel.id, status: 'ACTIVE' },
      });
      const policy = await tx.procurementApprovalPolicy.create({data:{tenantId:u.tenantId,primaryApproverId:u.id,createdById:u.id}});
      const authority = await tx.authorityRule.create({data:{tenantId:u.tenantId,hotelId:hotel.id,role:'OWNER',action:'APPROVE',name:'Hotel owner approves every order'}});
      await appendAuditEntry({entityName:'PROCUREMENT_APPROVAL_POLICY',entityId:policy.id,actionType:'CREATED',tenantId:u.tenantId,actorId:u.id,actorRole:u.platformRole,changes:{primaryApproverId:u.id,authorityRuleId:authority.id,role:'OWNER',activation:'ACCOUNT_VERIFICATION_REQUIRED',propertyId:property.id}},tx);
      resource = hotel;
    } else if (u.platformRole === 'SUPPLIER') {
      const supplier = await tx.supplier.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, address: b.address || undefined, city: b.city, governorate: b.governorate, phone: b.phone || undefined, email: u.email, status: 'ACTIVE', isVerified: false } });
      // Hybrid activation: verified supplier email opens basic non-financial access;
      // quoting, orders and funding remain gated by tax + profile verification.
      await tx.user.update({ where: { id: u.id }, data: { supplierId: supplier.id, status: 'ACTIVE' } });
      resource = supplier;
    } else if (u.platformRole === 'SHIPPING') {
      resource = await tx.carrierProfile.create({ data: { userId: u.id, tenantId: u.tenantId, city: b.city, governorate: b.governorate, address: b.address || undefined, taxId: b.taxId || undefined, vehicleCount: 1, zones: [], vehicleTypes: [], status: 'PENDING_VERIFICATION' } });
    } else {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${u.tenantId}))`;
      // Re-read inside the transaction, after the lock: u was loaded before the transaction opened, so
      // checking it here serialised the transactions while reading a stale snapshot and two concurrent
      // submits each created a company.
      const lockedUser = await tx.user.findFirst({ where: { id: u.id }, select: { factoringCompanyId: true } });
      if (lockedUser?.factoringCompanyId) throw new Error('FUNDER_ALREADY_CONNECTED');
      resource = await tx.factoringCompany.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, contactEmail: u.email, contactPhone: b.phone || undefined } });
      await tx.user.update({ where: { id: u.id }, data: { factoringCompanyId: resource.id } });
    }
    const progress = await tx.onboardingProgress.upsert({ where: { userId: u.id }, create: { userId: u.id, tenantId: u.tenantId, platformRole: u.platformRole, overallStatus: 'COMPLETED', completedAt: new Date() }, update: { overallStatus: 'COMPLETED', completedAt: new Date() } });
    await appendAuditEntry({ entityName: 'ONBOARDING', entityId: resource.id, actionType: 'COMPLETED', tenantId: u.tenantId, actorId: u.id, actorRole: u.platformRole, changes: { actorType: u.platformRole, pendingVerification: u.status === 'PENDING_VERIFICATION' } }, tx);
    return { resource, property, progress };
  });
  return NextResponse.json({ ...result, pendingVerification: u.status === 'PENDING_VERIFICATION' }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'HOTEL_ALREADY_CONNECTED') return NextResponse.json({error:'Your hotel profile is already connected. Refresh the page.'},{status:409});
    if (error instanceof Error && error.message === 'FUNDER_ALREADY_CONNECTED') return NextResponse.json({error:'Your funder profile is already connected. Refresh the page.'},{status:409});
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'An organization with this tax ID or contact identity already exists.' }, { status: 409 });
    }
    throw error;
  }
}
