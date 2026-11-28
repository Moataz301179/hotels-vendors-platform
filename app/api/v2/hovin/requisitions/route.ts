import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

const Schema = z.object({ department: z.string().min(1), costCenter: z.string().min(1), items: z.array(z.object({ name: z.string().min(1), qty: z.number().positive(), unit: z.string().optional() })).min(1), notes: z.string().optional() });

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:read"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_READ_REQUIRED" }, { status: 403 }); throw e; }
  const items = await prisma.procurementRequisition.findMany({ where: { tenantId: actor.tenantId }, orderBy: { createdAt: "desc" }, take: 100 }).catch(() => []);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "order:create"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "ORDER_CREATE_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const requisition = await prisma.procurementRequisition.create({ data: { tenantId: actor.tenantId, requestedById: actor.id, department: body.data.department, costCenter: body.data.costCenter, items: body.data.items as any, notes: body.data.notes || null, status: "PENDING_APPROVAL" } });
  return NextResponse.json({ requisition }, { status: 201 });
}
