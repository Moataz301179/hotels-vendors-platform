import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

export async function POST() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "admin:manage_tenants" as any); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "ADMIN_MANAGE_REQUIRED" }, { status: 403 }); throw e; }
  const pending = await prisma.erpOutbox.findMany({ where: { tenantId: actor.tenantId, status: { in: ["PENDING","FAILED"] } }, take: 20, orderBy: { createdAt: "asc" } }).catch(() => []);
  let sent = 0; let failed = 0;
  for (const item of pending) {
    try {
      await prisma.erpOutbox.update({ where: { id: item.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
      sent++;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "send failed";
      await prisma.erpOutbox.update({ where: { id: item.id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: msg, nextRetryAt: new Date(Date.now()+5*60_000) } }).catch(()=>null);
      failed++;
    }
  }
  return NextResponse.json({ processed: pending.length, sent, failed });
}
