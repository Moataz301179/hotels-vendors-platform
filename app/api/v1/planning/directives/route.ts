import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { createDirective } from "@/lib/planning/service";
import { planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

const allocationSchema = z.object({
  category: z.string().min(1).max(60),
  budget: z.number().nonnegative(),
  tolerancePct: z.number().min(0).max(100).optional(),
});

const createSchema = z.object({
  periodStart: z.string().min(8),
  periodEnd: z.string().min(8),
  budgetEnvelope: z.number().positive(),
  tolerancePct: z.number().min(0).max(100).optional(),
  currency: z.string().min(3).max(3).optional(),
  propertyId: z.string().min(1).nullable().optional(),
  parameters: z.record(z.string(), z.unknown()).optional(),
  allocations: z.array(allocationSchema).min(1),
});

export async function GET() {
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
  if (denied) return denied;
  const { tenantId, hotelId } = context.ctx;
  const directives = await prisma.planningDirective.findMany({
    where: { tenantId, ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}) },
    include: { allocations: true, schedules: { include: { lines: true } } },
    orderBy: [{ periodStart: "desc" }, { version: "desc" }],
    take: 50,
  });
  return NextResponse.json({ directives }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.propose);
  if (denied) return denied;
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_DIRECTIVE_INPUT", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  }
  const body = parsed.data;
  const propertyId = context.ctx.hotelId ?? body.propertyId ?? null;
  try {
    const directive = await createDirective({
      tenantId: context.ctx.tenantId,
      propertyId,
      periodStart: body.periodStart,
      periodEnd: body.periodEnd,
      currency: body.currency,
      budgetEnvelope: body.budgetEnvelope,
      tolerancePct: body.tolerancePct ?? null,
      parameters: body.parameters ?? null,
      allocations: body.allocations,
      createdById: context.ctx.actor.id,
      actorRole: context.ctx.actor.platformRole,
    });
    return NextResponse.json({ directive }, { status: 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
