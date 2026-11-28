import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

const Schema = z.object({ sessionId: z.string().min(1), accepted: z.literal(true) });
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const s = await prisma.funderOnboardingSession.findFirst({ where: { id: body.data.sessionId, tenantId: actor.tenantId, userId: actor.id } });
  if (!s) return NextResponse.json({ error: "SESSION_NOT_FOUND" }, { status: 404 });
  const updated = await prisma.funderOnboardingSession.update({ where: { id: s.id }, data: { agreementId: id, agreementSignedAt: new Date(), status: "DOCS_PENDING_SIGN_OFF" } });
  return NextResponse.json({ session: updated });
}
