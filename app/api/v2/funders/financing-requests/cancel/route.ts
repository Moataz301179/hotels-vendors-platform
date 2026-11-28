import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

const Schema = z.object({ requestId: z.string().min(1) });
export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const fr = await prisma.financingRequest.findFirst({ where: { id: body.data.requestId, tenantId: actor.tenantId } });
  if (!fr) return NextResponse.json({ error: "REQUEST_NOT_FOUND" }, { status: 404 });
  const updated = await prisma.financingRequest.update({ where: { id: fr.id }, data: { status: "CANCELLED" } });
  return NextResponse.json({ request: updated });
}
