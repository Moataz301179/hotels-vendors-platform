import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { requestCcpDecision, isCcpProfileId, type CcpProfileId } from "@/hv-ccp/contracts/nextjs_ccp_bridge";
import { recordConsoleProjection } from "@/hv-ccp/contracts/console_projection";

// The adapter team supplies a server-recorded, approved input snapshot. Never
// accept commercial records or tenant credentials from the mobile request.
const Schema = z.object({ inputSnapshotId: z.string().min(1) }).strict();

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  if (!["HOTEL", "ADMIN"].includes(actor.platformRole)) return NextResponse.json({ error: "HOTEL_ROLE_REQUIRED" }, { status: 403 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create"); }
  catch (error) { if (error instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_PERMISSION_REQUIRED" }, { status: 403 }); throw error; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });

  const snapshot = await prisma.auditLog.findFirst({ where: { id: body.data.inputSnapshotId, tenantId: actor.tenantId } });
  const input = Snapshot.safeParse(snapshot?.changes);
  if (!input.success || !snapshot?.actorId) return NextResponse.json({ error: 'CCP_APPROVED_INPUT_REQUIRED' }, { status: 409 });
  // Each credential must be provisioned with the engine's matching tenant scope.
  let tenantConfig: { engineUrl: string; apiKey: string; profile?: unknown } | undefined;
  try { tenantConfig = JSON.parse(process.env.CCP_TENANT_CONFIG_JSON || '{}')[actor.tenantId]; } catch { /* fail closed */ }
  if (!tenantConfig) return NextResponse.json({ error: 'CCP_NOT_CONFIGURED' }, { status: 503 });
  const rawProfile = tenantConfig.profile ?? 'hv_plan_v2';
  if (!isCcpProfileId(rawProfile)) return NextResponse.json({ error: 'CCP_PROFILE_NOT_ENABLED' }, { status: 503 });
  const profile: CcpProfileId = rawProfile;
  const snapshotProfile = input.data.profile ?? 'hv_plan_v2';
  if (!isCcpProfileId(snapshotProfile) || snapshotProfile !== profile) {
    await prisma.auditLog.create({ data: { tenantId: actor.tenantId, actorId: actor.id, entityId: snapshot.id, changes: { kind: 'CCP_DECISION_FAILED', profile, snapshotProfile, reason: 'CCP_PROFILE_MISMATCH' } } });
    return NextResponse.json({ error: 'CCP_PROFILE_MISMATCH', reason: 'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT' }, { status: 409 });
  }
  const credentials = { engineUrl: tenantConfig.engineUrl, apiKey: tenantConfig.apiKey, profile };
  try {
    const result = await requestCcpDecision(input.data.records, credentials);
    const run = await prisma.auditLog.create({ data: {
      tenantId: actor.tenantId, actorId: actor.id, entityId: snapshot.id,
      changes: { kind: 'CCP_DECISION_RECEIVED', sample: input.data.sample, inputSnapshotId: snapshot.id, profile, result: JSON.parse(JSON.stringify(result)) },
    } });
    // Raw engine results can contain private supplier economics. Record a buyer-safe
    // presentation projection from the stored engine result before hotel users see it.
    const projection = await recordConsoleProjection({
      tenantId: actor.tenantId, actorId: actor.id, hotelId: actor.tenantId, solverRunId: run.id,
      rawResult: result, profile, client: prisma as any,
    });
    if (!projection.ok) return NextResponse.json({ error: projection.error }, { status: 502 });
    return NextResponse.json({ solverRunId: run.id, sample: input.data.sample, status: 'RECORDED_REQUIRES_REVIEW', projectionId: projection.value.id });
  } catch {
    await prisma.auditLog.create({ data: { tenantId: actor.tenantId, actorId: actor.id, entityId: snapshot.id, changes: { kind: 'CCP_DECISION_FAILED', profile } } });
    return NextResponse.json({ error: 'CCP_DECISION_FAILED' }, { status: 502 });
  }
}

const Snapshot = z.object({
  kind: z.literal('CCP_RUN_INPUT_APPROVED'),
  sample: z.boolean(),
  records: z.array(z.record(z.string(), z.unknown())).min(1),
  profile: z.enum(['hv_plan_v2','hv_plan_v3']).optional(),
});
