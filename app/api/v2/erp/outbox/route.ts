import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { enqueueOutbox } from "@/lib/hovin/outbox";

const Schema = z.object({ entity: z.enum(["PO","GRN","INVOICE","CREDIT_NOTE","DEBIT_NOTE"]), entityId: z.string().min(1), payload: z.record(z.string(), z.unknown()) });

export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "admin:read" as any); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "ADMIN_READ_REQUIRED" }, { status: 403 }); throw e; }
  const items = await prisma.erpOutbox.findMany({ where: { tenantId: actor.tenantId }, orderBy: { createdAt: "desc" }, take: 100 }).catch(() => []);
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "admin:manage_tenants" as any); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "ADMIN_MANAGE_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const item = await enqueueOutbox({ tenantId: actor.tenantId, entity: body.data.entity, entityId: body.data.entityId, payload: body.data.payload as Record<string, unknown> });
  return NextResponse.json({ item }, { status: 201 });
}
