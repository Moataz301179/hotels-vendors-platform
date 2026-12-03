import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { requirePermission } from '@/lib/auth/rbac';
import { z } from 'zod';
import { persistApprovedDecision, isCcpProfileId } from '@/hv-ccp/contracts/nextjs_ccp_bridge';

const Presentation = z.object({
  kind: z.literal('CCP_SUMMARY_SHOWN'),
  solverRunId: z.string().min(1), hotelId: z.string().min(1),
  shownTo: z.string().min(1), summaryShownAt: z.string().datetime(),
  summarySha256: z.string().regex(/^[a-f0-9]{64}$/),
  profile: z.enum(['hv_plan_v2','hv_plan_v3']).optional(),
  summary: z.object({lines:z.tuple([z.string(),z.string(),z.string()]), certificate_verdict:z.string().nullable(), status:z.string().nullable(), profile:z.enum(['hv_plan_v2','hv_plan_v3']).optional()}),
});

/** Server-only integration entry point. The presentation must have been recorded
 * by the server from the stored engine result, never copied from a request body.
 * Uses the existing durable AuditLog, so no additional HTTP endpoint is needed. */
export async function approveCcpPresentation(presentationId: string) {
  const actor = await getActor();
  if (!actor || !actor.name?.trim()) throw new Error('NAMED_APPROVER_REQUIRED');
  await requirePermission({userId:actor.id, tenantId:actor.tenantId, platformRole:actor.platformRole}, 'order:approve');
  return prisma.$transaction(async tx => {
    const shown = await tx.auditLog.findFirst({where:{id:presentationId, tenantId:actor.tenantId}});
    const parsed = Presentation.safeParse(shown?.changes);
    if (!parsed.success || parsed.data.shownTo !== actor.id) throw new Error('SUMMARY_NOT_SHOWN');
    const p = parsed.data;
    const run = await tx.auditLog.findFirst({where:{id:p.solverRunId, tenantId:actor.tenantId}});
    if (!run) throw new Error('RUN_MISMATCH');
    const now = new Date();
    if (Date.parse(p.summaryShownAt) > now.getTime()) throw new Error('BAD_TIMESTAMP');
    const profile = p.profile ?? p.summary.profile ?? 'hv_plan_v2';
    if (!isCcpProfileId(profile)) throw new Error('CCP_PROFILE_UNSUPPORTED');
    const summary = {...p.summary, profile};
    return persistApprovedDecision(
      {sub:actor.id,orgId:actor.tenantId,hotelId:p.hotelId,exp:Math.floor(now.getTime()/1000)+60},
      summary,
      {approvedBy:actor.id,approvedAt:now.toISOString(),summaryShownAt:p.summaryShownAt,summarySha256:p.summarySha256,solverRunId:p.solverRunId},
      p.solverRunId, actor.name, true,
      async record => {
        const approval = await tx.auditLog.create({data:{tenantId:actor.tenantId,actorId:actor.id,entityId:p.solverRunId,
          changes:{kind:'CCP_HUMAN_APPROVAL',presentationId,profile,...record}}});
        await tx.auditLog.create({data:{tenantId:actor.tenantId,actorId:actor.id,entityId:approval.id,
          changes:{kind:'CCP_APPROVAL_RECORDED',solverRunId:p.solverRunId,summarySha256:p.summarySha256,presentationId,profile}}});
      },
    );
  });
}
