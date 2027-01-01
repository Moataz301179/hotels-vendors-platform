import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { executeSchedule } from "@/lib/planning/service";
import { planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

type RouteContext = { params: Promise<{ id: string }> };

const schema = z.object({
  idempotencyKey: z.string().min(8).max(200),
});

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_EXECUTION_INPUT" }, { status: 400 });
  const { tenantId, hotelId } = context.ctx;
  const schedule = await prisma.planningSchedule.findFirst({
    where: { id, tenantId, ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}) },
    select: { id: true },
  });
  if (!schedule) return NextResponse.json({ error: "SCHEDULE_NOT_FOUND" }, { status: 404 });
  try {
    const result = await executeSchedule({
      tenantId,
      scheduleId: id,
      actorId: context.ctx.actor.id,
      idempotencyKey: parsed.data.idempotencyKey,
    });
    return NextResponse.json(result, { status: result.replayed ? 200 : 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
