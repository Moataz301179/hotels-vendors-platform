import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

/**
 * The supplier's own operating identity.
 *
 * The verified website is the supplier's to set: catalogue submissions are only
 * accepted when the product image and its source page sit on this host. Nothing
 * here grants verification, and an operator cannot set this field on the
 * supplier's behalf.
 */

function normaliseWebsite(raw: string): { ok: true; origin: string } | { ok: false; code: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, code: 'WEBSITE_REQUIRED' };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return { ok: false, code: 'WEBSITE_INVALID' };
  }
  if (url.protocol !== 'https:') return { ok: false, code: 'WEBSITE_MUST_USE_HTTPS' };
  if (url.username || url.password) return { ok: false, code: 'WEBSITE_MUST_NOT_CARRY_CREDENTIALS' };
  if (!url.hostname.includes('.')) return { ok: false, code: 'WEBSITE_INVALID' };
  return { ok: true, origin: url.origin };
}

async function supplierActor() {
  const actor = await getActor();
  if (!actor) return { error: NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 }) };
  if (actor.platformRole !== 'SUPPLIER' || !actor.supplierId) {
    return { error: NextResponse.json({ error: 'SUPPLIER_ROLE_REQUIRED' }, { status: 403 }) };
  }
  const supplier = await prisma.supplier.findFirst({
    where: { id: actor.supplierId, tenantId: actor.tenantId, deletedAt: null },
    select: {
      id: true, name: true, legalName: true, taxId: true, commercialReg: true, website: true,
      phone: true, email: true, city: true, governorate: true, address: true,
      isVerified: true, status: true, verificationNote: true, verificationDecidedAt: true,
    },
  });
  if (!supplier) return { error: NextResponse.json({ error: 'SUPPLIER_PROFILE_NOT_FOUND' }, { status: 404 }) };
  return { actor, supplier };
}

export async function GET() {
  const result = await supplierActor();
  if ('error' in result) return result.error;
  return NextResponse.json({ supplier: result.supplier });
}

export async function PATCH(req: Request) {
  const result = await supplierActor();
  if ('error' in result) return result.error;
  const { actor, supplier } = result;

  const parsed = z.object({ website: z.string().trim().max(300) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your website address' }, { status: 400 });

  const normalised = normaliseWebsite(parsed.data.website);
  if (!normalised.ok) return NextResponse.json({ error: normalised.code }, { status: 400 });
  if (normalised.origin === supplier.website) return NextResponse.json({ supplier, unchanged: true });

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.supplier.update({
      where: { id: supplier.id },
      data: { website: normalised.origin },
      select: { id: true, name: true, legalName: true, taxId: true, commercialReg: true, website: true, phone: true, email: true, city: true, governorate: true, address: true, isVerified: true, status: true, verificationNote: true, verificationDecidedAt: true },
    });
    await appendAuditEntry({
      entityName: 'SUPPLIER',
      entityId: supplier.id,
      actionType: 'UPDATED',
      tenantId: actor.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        reason: 'SUPPLIER_WEBSITE_RECORDED',
        from: supplier.website,
        to: normalised.origin,
        wasVerifiedAtChange: supplier.isVerified,
      },
    }, tx);
    return next;
  });

  return NextResponse.json({ supplier: updated, unchanged: false });
}
