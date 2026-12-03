import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

/**
 * Platform review of a supplier's operating identity.
 *
 * This is the only place a supplier becomes eligible to trade. It is a human
 * decision: an ADMIN records the decision, the evidence it rests on and the
 * reason. Nothing here is automatic, and a supplier can never verify itself:
 * the reviewer's own workspace is refused as a subject, and the public
 * onboarding route keeps writing `isVerified: false`.
 */

const EVIDENCE_ITEMS = ['tax_id', 'commercial_reg', 'legal_name', 'address', 'contact', 'documents'] as const;

async function reviewer() {
  const actor = await getActor();
  return actor && actor.platformRole === 'ADMIN' ? actor : null;
}

export async function GET() {
  const actor = await reviewer();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });

  const suppliers = await prisma.supplier.findMany({
    where: { deletedAt: null, status: { in: ['ACTIVE', 'PENDING', 'REJECTED'] } },
    select: {
      id: true, name: true, legalName: true, taxId: true, commercialReg: true,
      city: true, governorate: true, address: true, phone: true, email: true,
      certifications: true, website: true, isVerified: true, status: true, tenantId: true, createdAt: true,
      verificationNote: true, verificationDecidedAt: true, verificationDecidedBy: true,
    },
    // Unverified work sits at the top of the queue: it is the only work waiting.
    orderBy: [{ isVerified: 'asc' }, { createdAt: 'asc' }],
    take: 200,
  });
  const supplierIds = suppliers.map((s) => s.id);
  const tenantIds = Array.from(new Set(suppliers.map((s) => s.tenantId)));
  const [tenants, audits] = await Promise.all([
    prisma.tenant.findMany({ where: { id: { in: tenantIds } }, select: { id: true, verificationStatus: true, taxId: true, verifiedAt: true } }),
    prisma.supplierAudit.findMany({
      where: { supplierId: { in: supplierIds }, deletedAt: null },
      select: { id: true, supplierId: true, auditorName: true, auditDate: true, status: true, reportUrl: true, notes: true },
      orderBy: { auditDate: 'desc' },
    }),
  ]);
  const tenantById = new Map(tenants.map((t) => [t.id, t]));

  return NextResponse.json({
    suppliers: suppliers.map((s) => {
      const tenant = tenantById.get(s.tenantId);
      return {
        ...s,
        tenantVerificationStatus: tenant?.verificationStatus ?? null,
        tenantTaxId: tenant?.taxId ?? null,
        tenantVerifiedAt: tenant?.verifiedAt ?? null,
        documents: audits.filter((a) => a.supplierId === s.id),
      };
    }),
  });
}

export async function PATCH(req: Request) {
  const actor = await reviewer();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });

  const parsed = z.object({
    id: z.string().min(1),
    decision: z.enum(['APPROVE', 'REJECT']),
    reviewNote: z.string().trim().min(10).max(1000),
    evidenceReviewed: z.array(z.string().max(40)).max(EVIDENCE_ITEMS.length).default([]),
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'A decision and a review note of at least 10 characters are required' }, { status: 400 });
  }
  const { id, decision, reviewNote } = parsed.data;
  const evidenceReviewed = Array.from(new Set(parsed.data.evidenceReviewed.filter((item) => (EVIDENCE_ITEMS as readonly string[]).includes(item))));
  if (decision === 'APPROVE' && !evidenceReviewed.includes('tax_id')) {
    return NextResponse.json({ error: 'Confirm the tax identity before verifying a supplier' }, { status: 400 });
  }

  const supplier = await prisma.supplier.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true, name: true, tenantId: true, isVerified: true, status: true,
      legalName: true, taxId: true, commercialReg: true, city: true, governorate: true, certifications: true,
    },
  });
  if (!supplier) return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });

  // Self-verification guard: the reviewer cannot review the workspace they act in.
  if (supplier.tenantId === actor.tenantId) {
    return NextResponse.json({ error: 'REVIEWER_CANNOT_REVIEW_OWN_WORKSPACE' }, { status: 403 });
  }

  const tenant = await prisma.tenant.findFirst({ where: { id: supplier.tenantId, deletedAt: null }, select: { id: true, taxId: true, verificationStatus: true } });
  if (!tenant) return NextResponse.json({ error: 'Supplier workspace not found' }, { status: 404 });
  if (decision === 'APPROVE' && !(tenant.taxId || supplier.taxId)) {
    return NextResponse.json({ error: 'A tax ID is required before a supplier can be verified for financial activity' }, { status: 409 });
  }

  const documents = await prisma.supplierAudit.findMany({ where: { supplierId: supplier.id, deletedAt: null }, select: { id: true }, orderBy: { auditDate: 'desc' } });
  const decidedAt = new Date();
  const nextTenantStatus = decision === 'APPROVE' ? 'VERIFIED' : 'REJECTED';

  await prisma.$transaction(async (tx) => {
    await tx.supplier.update({
      where: { id: supplier.id },
      data: {
        isVerified: decision === 'APPROVE',
        verificationNote: reviewNote,
        verificationDecidedAt: decidedAt,
        verificationDecidedBy: actor.id,
      },
    });
    await tx.tenant.update({
      where: { id: tenant.id },
      data: decision === 'APPROVE'
        ? { verificationStatus: 'VERIFIED', verifiedAt: decidedAt, verifiedBy: actor.id }
        : { verificationStatus: 'REJECTED', verifiedAt: null, verifiedBy: actor.id },
    });
    await appendAuditEntry({
      entityName: 'SUPPLIER',
      entityId: supplier.id,
      actionType: 'STATUS_CHANGED',
      tenantId: supplier.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        reason: 'SUPPLIER_VERIFICATION_DECISION',
        decision,
        reviewNote,
        evidenceReviewed,
        from: { isVerified: supplier.isVerified, tenantVerificationStatus: tenant.verificationStatus },
        to: { isVerified: decision === 'APPROVE', tenantVerificationStatus: nextTenantStatus },
        // The identity the decision rested on, captured at decision time so a
        // later edit to the supplier record cannot rewrite the evidence.
        reviewedIdentity: {
          legalName: supplier.legalName,
          taxId: supplier.taxId,
          commercialReg: supplier.commercialReg,
          city: supplier.city,
          governorate: supplier.governorate,
          certifications: supplier.certifications,
          documentIds: documents.map((d) => d.id),
        },
      },
    }, tx);
  });

  return NextResponse.json({
    updated: true,
    supplierId: supplier.id,
    isVerified: decision === 'APPROVE',
    tenantVerificationStatus: nextTenantStatus,
    decidedAt: decidedAt.toISOString(),
  });
}
