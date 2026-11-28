import { NextResponse } from 'next/server';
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
  const resourceComplete = u.platformRole === 'HOTEL' ? hotel > 0 : u.platformRole === 'SUPPLIER' ? supplier > 0 : u.platformRole === 'SHIPPING' ? carrier > 0 : u.platformRole === 'FACTORING' ? funder > 0 : true;
  const complete = resourceComplete && progress?.overallStatus === 'ACTIVE_ELIGIBLE';
  return { complete, resourceComplete, platformRole: u.platformRole, tenantId: u.tenantId, status: u.status, pendingVerification: u.status === 'PENDING_VERIFICATION', resources: { hotel, supplier, carrier, funder }, progress };
}

export async function GET() {
  const state = await loadState();
  return state ? NextResponse.json(state) : NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
}

export async function POST(req: Request) {
  const u = await getOnboardingActor();
  if (!u) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  const parsed = z.object({ name: z.string().trim().min(2).max(160), taxId: z.string().trim().max(80), city: z.string().trim().min(1).max(100), governorate: z.string().trim().min(1).max(100), address: z.string().max(300).optional(), phone: z.string().max(50).optional() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter valid organization details and a tax ID where required' }, { status: 400 });
  const b = parsed.data;
  if (!b.name || !b.city || !b.governorate || (u.platformRole !== 'SHIPPING' && !b.taxId)) return NextResponse.json({ error: 'name, city and governorate are required; taxId is required for this actor type' }, { status: 400 });
  if (u.platformRole === 'HOTEL' && await prisma.hotel.findFirst({ where: { tenantId: u.tenantId, deletedAt: null }, select: { id: true } })) return NextResponse.json({ error: 'Your hotel profile is already connected. Refresh the page.' }, { status: 409 });
  if (u.platformRole === 'SUPPLIER' && await prisma.supplier.findFirst({ where: { tenantId: u.tenantId, deletedAt: null }, select: { id: true } })) return NextResponse.json({ error: 'Your supplier profile is already connected. Refresh the page.' }, { status: 409 });
  if (!['HOTEL', 'SUPPLIER', 'SHIPPING', 'FACTORING'].includes(u.platformRole)) return NextResponse.json({ error: 'Unsupported onboarding actor' }, { status: 400 });
  try {
  const result = await prisma.$transaction(async tx => {
    if (u.platformRole === 'HOTEL' || u.platformRole === 'SUPPLIER' || u.platformRole === 'FACTORING') {
      await tx.tenant.update({ where: { id: u.tenantId }, data: { name: b.name, legalName: b.name, taxId: b.taxId, verificationStatus: 'PENDING', verifiedAt: null, verifiedBy: null } });
    }
    let resource: { id: string };
    if (u.platformRole === 'HOTEL') {
      const hotel = await tx.hotel.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, address: b.address || undefined, city: b.city, governorate: b.governorate, phone: b.phone || undefined, email: u.email } });
      await tx.user.update({ where: { id: u.id }, data: { hotelId: hotel.id } });
      resource = hotel;
    } else if (u.platformRole === 'SUPPLIER') {
      const supplier = await tx.supplier.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, address: b.address || undefined, city: b.city, governorate: b.governorate, phone: b.phone || undefined, email: u.email, status: 'ACTIVE', isVerified: false } });
      await tx.user.update({ where: { id: u.id }, data: { supplierId: supplier.id } });
      resource = supplier;
    } else if (u.platformRole === 'SHIPPING') {
      resource = await tx.carrierProfile.create({ data: { userId: u.id, tenantId: u.tenantId, city: b.city, governorate: b.governorate, address: b.address || undefined, taxId: b.taxId || undefined, vehicleCount: 1, zones: [], vehicleTypes: [], status: 'PENDING_VERIFICATION' } });
    } else {
      resource = await tx.factoringCompany.create({ data: { tenantId: u.tenantId, name: b.name, legalName: b.name, taxId: b.taxId, contactEmail: u.email, contactPhone: b.phone || undefined } });
      await tx.user.update({ where: { id: u.id }, data: { factoringCompanyId: resource.id } });
    }
    const progress = await tx.onboardingProgress.upsert({ where: { userId: u.id }, create: { userId: u.id, tenantId: u.tenantId, platformRole: u.platformRole, overallStatus: 'DOCS_PENDING_SIGN_OFF', eligibilityStatus: 'PENDING' }, update: { overallStatus: 'DOCS_PENDING_SIGN_OFF', eligibilityStatus: 'PENDING' } });
    await appendAuditEntry({ entityName: 'ONBOARDING', entityId: resource.id, actionType: 'STATUS_CHANGED', tenantId: u.tenantId, actorId: u.id, actorRole: u.platformRole, changes: { actorType: u.platformRole, pendingVerification: u.status === 'PENDING_VERIFICATION', overallStatus: 'DOCS_PENDING_SIGN_OFF' } }, tx);
    return { resource, progress };
  });
  return NextResponse.json({ ...result, pendingVerification: u.status === 'PENDING_VERIFICATION' }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'An organization with this tax ID or contact identity already exists.' }, { status: 409 });
    }
    throw error;
  }
}
