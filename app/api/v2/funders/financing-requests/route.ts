import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";
import { requireActiveEligibility } from "@/lib/auth/eligibility";
import { funderFeatureEnabled } from "@/lib/funder/registry";

const Schema = z.object({ funderId: z.string().min(1), amount: z.number().positive(), currency: z.string().default("EGP"), invoiceId: z.string().optional(), orderId: z.string().optional(), idempotencyKey: z.string().min(8).max(128) });
export async function POST(request: Request) {
  if (!funderFeatureEnabled()) return NextResponse.json({ error: "EMBEDDED_FUNDER_FEATURE_DISABLED" }, { status: 403 });
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  try { if (actor.platformRole !== "ADMIN") await requireActiveEligibility(actor.id); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: (e as any).status || 403 }); }
  const body = Schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  const existing = await prisma.financingRequest.findFirst({ where: { tenantId: actor.tenantId, idempotencyKey: body.data.idempotencyKey } });
  if (existing) return NextResponse.json({ request: existing, idempotent: true });
  const session = await prisma.funderOnboardingSession.findFirst({ where: { tenantId: actor.tenantId, userId: actor.id, funderId: body.data.funderId, status: "ACTIVE_ELIGIBLE" } });
  if (!session) return NextResponse.json({ error: "FUNDER_ONBOARDING_NOT_ELIGIBLE" }, { status: 403 });
  const fr = await prisma.financingRequest.create({ data: { tenantId: actor.tenantId, userId: actor.id, funderId: body.data.funderId, amount: body.data.amount, currency: body.data.currency, invoiceId: body.data.invoiceId, orderId: body.data.orderId, idempotencyKey: body.data.idempotencyKey, status: "PENDING" } });
  return NextResponse.json({ request: fr }, { status: 201 });
}
