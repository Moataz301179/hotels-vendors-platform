import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { requireActiveEligibility } from '@/lib/auth/eligibility';
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { funderFeatureEnabled } from "@/lib/funder/registry";

const Schema = z.object({ funderId: z.string().min(1) });

export async function POST(request: Request) {
  if (!funderFeatureEnabled()) return NextResponse.json({ error: "EMBEDDED_FUNDER_FEATURE_DISABLED" }, { status: 403 });
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') { try { await requireActiveEligibility(actor.id); } catch (e: any) { if (e?.message === 'ACTIVE_ELIGIBILITY_REQUIRED') return NextResponse.json({ error: 'ACTIVE_ELIGIBILITY_REQUIRED' }, { status: 403 }); throw e; } }
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const session = await prisma.funderOnboardingSession.create({ data: { tenantId: actor.tenantId, userId: actor.id, funderId: body.data.funderId, status: "KYC_PENDING" } });
  return NextResponse.json({ session }, { status: 201 });
}
