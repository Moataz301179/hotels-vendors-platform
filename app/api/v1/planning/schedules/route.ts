import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { createSchedule } from "@/lib/planning/service";
import { planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

const lineSchema = z.object({
  productId: z.string().min(1).nullable().optional(),
  supplierId: z.string().min(1).nullable().optional(),
  description: z.string().max(400).nullable().optional(),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  deliveryDate: z.string().min(8),
  batch: z.string().max(120).nullable().optional(),
  expiryDate: z.string().min(8).nullable().optional(),
});

const schema = z.object({
  directiveId: z.string().min(1),
  category: z.string().min(1).max(60),
  weekStart: z.string().min(8),
  weekEnd: z.string().min(8),
  propertyId: z.string().min(1).nullable().optional(),
  currency: z.string().min(3).max(3).optional(),
  lines: z.array(lineSchema).min(1),
});

export async function GET() {
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
  if (denied) return denied;
  const { tenantId, hotelId } = context.ctx;
  const schedules = await prisma.planningSchedule.findMany({
    where: { tenantId, ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}) },
    include: { lines: true },
    orderBy: [{ weekStart: "desc" }],
    take: 100,
  });
  return NextResponse.json({ schedules }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.propose);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_SCHEDULE_INPUT", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  }
  const body = parsed.data;
  try {
    const schedule = await createSchedule({
      tenantId: context.ctx.tenantId,
      propertyId: context.ctx.hotelId ?? body.propertyId ?? null,
      directiveId: body.directiveId,
      category: body.category,
      weekStart: body.weekStart,
      weekEnd: body.weekEnd,
      currency: body.currency,
      lines: body.lines,
      createdById: context.ctx.actor.id,
      actorRole: context.ctx.actor.platformRole,
    });
    return NextResponse.json({ schedule }, { status: 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
