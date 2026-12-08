import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

/**
 * Administrator provisioning for funder console accounts.
 *
 * A funder is never a public signup role (lib/v2-auth.ts). An administrator
 * creates the funder company and its first account here; the person at the
 * funder then signs in with that email, and an administrator approves the
 * pending registration in the organization review queue before it can act.
 * The account carries no Clerk subject until that first verified sign-in.
 *
 * This route never writes licence evidence. FRA evidence is entered on the
 * funder network register, and a funder without verified evidence stays
 * unselectable on every order.
 */

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const createSchema = z.object({
  email: z.string().trim().max(320).regex(emailPattern),
  name: z.string().trim().min(2).max(160),
  factoringCompanyId: z.string().trim().min(1).max(64).optional(),
  companyName: z.string().trim().min(2).max(200).optional(),
  legalName: z.string().trim().max(200).optional(),
  taxId: z.string().trim().min(1).max(80).optional(),
}).strict();

async function requireAdmin() {
  const actor = await getActor();
  return actor && actor.platformRole === 'ADMIN' ? actor : null;
}

export async function GET() {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });
  const accounts = await prisma.user.findMany({
    where: { platformRole: 'FACTORING', deletedAt: null },
    select: {
      id: true, email: true, name: true, status: true, factoringCompanyId: true,
      createdAt: true, clerkUserId: true,
      factoringCompany: { select: { name: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return NextResponse.json(
    { accounts: accounts.map(account => ({ ...account, clerkUserId: Boolean(account.clerkUserId) })) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(request: Request) {
  const actor = await requireAdmin();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'INVALID_FUNDER_ACCOUNT', detail: 'An email and a name are required, with either an existing funder company or a company name and tax ID.' },
      { status: 400 },
    );
  }
  const input = parsed.data;
  const email = input.email.toLowerCase();

  if (!input.factoringCompanyId && (!input.companyName || !input.taxId)) {
    return NextResponse.json(
      { error: 'FUNDER_COMPANY_REQUIRED', detail: 'Choose an existing funder company, or supply a company name and tax ID.' },
      { status: 400 },
    );
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, platformRole: true, factoringCompanyId: true, status: true },
  });
  if (existing) {
    // Idempotent only for the same funder account. An existing hotel, vendor or
    // administrator identity is never repurposed into a funder console.
    if (existing.platformRole === 'FACTORING' && existing.factoringCompanyId
      && existing.factoringCompanyId === input.factoringCompanyId) {
      return NextResponse.json(
        { account: { id: existing.id, email, status: existing.status }, created: false },
        { status: 200 },
      );
    }
    return NextResponse.json(
      { error: 'EMAIL_IN_USE', detail: 'An account with this email already exists. A funder console needs its own identity.' },
      { status: 409 },
    );
  }

  try {
    const result = await prisma.$transaction(async tx => {
      let company = input.factoringCompanyId
        ? await tx.factoringCompany.findFirst({
            where: { id: input.factoringCompanyId, status: 'ACTIVE' },
            select: { id: true, tenantId: true, name: true },
          })
        : null;
      if (input.factoringCompanyId && !company) {
        return { error: 'FUNDER_COMPANY_NOT_FOUND', status: 404 } as const;
      }

      if (!company) {
        const slug = `hv-funder-${createHash('sha256').update(`${email}:${input.taxId}`).digest('hex').slice(0, 24)}`;
        const tenant = await tx.tenant.create({
          data: {
            name: input.companyName!,
            legalName: input.legalName ?? input.companyName!,
            slug,
            type: 'FACTORING_COMPANY',
          },
        });
        const created = await tx.factoringCompany.create({
          data: {
            tenantId: tenant.id,
            name: input.companyName!,
            legalName: input.legalName ?? input.companyName!,
            taxId: input.taxId!,
            contactEmail: email,
            status: 'ACTIVE',
          },
          select: { id: true, name: true },
        });
        company = { id: created.id, tenantId: tenant.id, name: created.name };
      }

      const role = await tx.role.upsert({
        where: { tenantId_name: { tenantId: company.tenantId, name: 'FACTORING_USER' } },
        update: {},
        create: { tenantId: company.tenantId, name: 'FACTORING_USER', isGlobal: false },
      });
      for (const code of ['order:read', 'invoice:read']) {
        const permission = await tx.permission.upsert({
          where: { code },
          update: {},
          create: { code, name: code === 'order:read' ? 'View Orders' : 'View Invoices' },
        });
        await tx.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
          update: {},
          create: { roleId: role.id, permissionId: permission.id },
        });
      }

      const user = await tx.user.create({
        data: {
          email,
          name: input.name,
          companyName: company.name,
          tenantId: company.tenantId,
          roleId: role.id,
          platformRole: 'FACTORING',
          factoringCompanyId: company.id,
          status: 'PENDING_VERIFICATION',
        },
        select: { id: true, email: true, name: true, status: true, platformRole: true, factoringCompanyId: true },
      });

      await appendAuditEntry({
        entityName: 'USER',
        entityId: user.id,
        actionType: 'CREATED',
        tenantId: company.tenantId,
        actorId: actor.id,
        actorRole: actor.platformRole,
        changes: {
          event: 'FUNDER_ACCOUNT_PROVISIONED',
          email,
          platformRole: 'FACTORING',
          factoringCompanyId: company.id,
          factoringCompanyName: company.name,
          activation: 'ADMIN_APPROVAL_AFTER_FIRST_VERIFIED_SIGN_IN',
        },
      }, tx);

      return {
        account: user,
        factoringCompany: { id: company.id, name: company.name },
        nextStep: 'The person signs in with this email; approve the pending registration before the account can act.',
      } as const;
    });

    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { error: 'FUNDER_COMPANY_EXISTS', detail: 'A funder company with this tax ID or email already exists. Choose the existing company instead.' },
        { status: 409 },
      );
    }
    throw error;
  }
}
