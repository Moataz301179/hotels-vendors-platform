import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { requestCcpDecision } from "@/hv-ccp/contracts/nextjs_ccp_bridge";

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
  let credentials: { engineUrl: string; apiKey: string } | undefined;
  try { credentials = JSON.parse(process.env.CCP_TENANT_CONFIG_JSON || '{}')[actor.tenantId]; } catch { /* fail closed */ }
  if (!credentials) return NextResponse.json({ error: 'CCP_NOT_CONFIGURED' }, { status: 503 });
  try {
    const result = await requestCcpDecision(input.data.records, credentials);
    const run = await prisma.auditLog.create({ data: {
      tenantId: actor.tenantId, actorId: actor.id, entityId: snapshot.id,
      changes: { kind: 'CCP_DECISION_RECEIVED', sample: input.data.sample, inputSnapshotId: snapshot.id, result: JSON.parse(JSON.stringify(result)) },
    } });
    // Raw engine results can contain private supplier economics. A separately
    // authorized presentation must project them before hotel users see them.
    return NextResponse.json({ solverRunId: run.id, sample: input.data.sample, status: 'RECORDED_REQUIRES_REVIEW' });
  } catch {
    await prisma.auditLog.create({ data: { tenantId: actor.tenantId, actorId: actor.id, entityId: snapshot.id, changes: { kind: 'CCP_DECISION_FAILED' } } });
    return NextResponse.json({ error: 'CCP_DECISION_FAILED' }, { status: 502 });
  }
}

const Snapshot = z.object({
  kind: z.literal('CCP_RUN_INPUT_APPROVED'),
  sample: z.boolean(),
  records: z.array(z.record(z.string(), z.unknown())).min(1),
});
