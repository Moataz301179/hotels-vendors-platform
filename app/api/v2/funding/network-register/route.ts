import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';
import { canMaintainNetworkLicence, networkLicenceEligibility, isFraSourceUrl } from '@/lib/funding/network-licence';

const evidenceInput = z.object({
  funderId: z.string().min(1), expectedUpdatedAt: z.string().datetime().nullable(),
  fraLegalNameAr: z.string().trim().min(1).max(300), fraLegalNameEn:z.string().trim().max(300).nullable(), fraLicenceNumber: z.number().int().positive().max(2147483647).nullable(),
  fraCompanyNumber:z.string().trim().max(100).nullable(), fraDecisionNumber:z.string().trim().max(100).nullable(), fraDecisionYear:z.number().int().min(1900).max(9999).nullable(),
  fraLicensedActivity: z.literal('FACTORING'),
  fraLicenceDate: z.string().datetime().nullable(), fraSourceUrl: z.string().trim().max(2000).nullable().refine(isFraSourceUrl),
  hvRecheckDue: z.string().datetime().nullable(), hvStatus: z.enum(['UNVERIFIED','VERIFIED','REVOKED_BY_HV']),
}).strict();

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
  if (!['ADMIN','HOTEL'].includes(actor.platformRole)) return NextResponse.json({error:'FORBIDDEN'},{status:403});
  const funders = await prisma.factoringCompany.findMany({include:{networkLicence:true},orderBy:{name:'asc'}});
  return NextResponse.json({funders:funders.map(f => ({id:f.id,name:f.networkLicence?.fraLegalNameEn || f.networkLicence?.fraLegalNameAr || f.legalName || f.name,
    eligibility:networkLicenceEligibility(f.networkLicence),
    ...(actor.platformRole === 'ADMIN' ? {evidence:f.networkLicence} : {}),
  }))}, {headers:{'Cache-Control':'private, no-store'}});
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({error:'UNAUTHENTICATED'},{status:401});
  if (!canMaintainNetworkLicence(actor.platformRole)) return NextResponse.json({error:'ADMIN_REQUIRED'},{status:403});
  const parsed=evidenceInput.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({error:'INVALID_LICENCE_EVIDENCE'},{status:400});
  const {funderId,expectedUpdatedAt,...input}=parsed.data;
  const now=new Date();
  const data={...input,fraLicenceDate:input.fraLicenceDate ? new Date(input.fraLicenceDate) : null,
    hvRecheckDue:input.hvRecheckDue ? new Date(input.hvRecheckDue) : null,
    hvVerifiedBy:input.hvStatus === 'VERIFIED' ? actor.id : null,
    hvVerifiedOn:input.hvStatus === 'VERIFIED' ? now : null};
  if (input.hvStatus === 'VERIFIED') {
    const eligibility=networkLicenceEligibility(data,now);
    if (!eligibility.selectable) return NextResponse.json({error:eligibility.reason},{status:422});
  }
  const result=await prisma.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${funderId}))`;
    const funder=await tx.factoringCompany.findUnique({where:{id:funderId},select:{id:true}});
    if (!funder) return {error:'FUNDER_NOT_FOUND',status:404} as const;
    const before=await tx.funderNetworkLicence.findUnique({where:{funderId}});
    if ((before?.updatedAt.toISOString() ?? null) !== expectedUpdatedAt) return {error:'EVIDENCE_CHANGED_REFRESH',status:409} as const;
    const evidence=await tx.funderNetworkLicence.upsert({where:{funderId},create:{funderId,...data},update:data});
    await appendAuditEntry({entityName:'FACTORING_COMPANY',entityId:funderId,actionType:'UPDATED',tenantId:actor.tenantId,
      actorId:actor.id,actorRole:actor.platformRole,changes:{event:'NETWORK_LICENCE_EVIDENCE_UPDATED',
        before:before ? JSON.parse(JSON.stringify(before)) : null,after:JSON.parse(JSON.stringify(evidence))}},tx);
    return {evidence} as const;
  });
  if ('error' in result) return NextResponse.json({error:result.error},{status:result.status});
  return NextResponse.json(result,{headers:{'Cache-Control':'private, no-store'}});
}
