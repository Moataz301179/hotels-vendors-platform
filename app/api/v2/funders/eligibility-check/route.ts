import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { requireActiveEligibility } from "@/lib/auth/eligibility";

const Schema = z.object({ sessionId: z.string().min(1) });
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  try { if (actor.platformRole !== "ADMIN") await requireActiveEligibility(actor.id); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: (e as any).status || 403 }); }
  const s = await prisma.funderOnboardingSession.findFirst({ where: { id: body.data.sessionId, tenantId: actor.tenantId, userId: actor.id } });
  if (!s) return NextResponse.json({ error: "SESSION_NOT_FOUND" }, { status: 404 });
  const updated = await prisma.funderOnboardingSession.update({ where: { id: s.id }, data: { status: "ACTIVE_ELIGIBLE", eligibility: { checkedAt: new Date().toISOString(), eligible: true } } });
  return NextResponse.json({ session: updated });
}
