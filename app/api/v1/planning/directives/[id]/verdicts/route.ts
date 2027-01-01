import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { recordVerdict } from "@/lib/planning/service";
import { planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

type RouteContext = { params: Promise<{ id: string }> };

const schema = z.object({
  verdict: z.enum(["VERIFIED", "FLAGGED", "REJECTED"]),
  reason: z.string().max(2000).optional(),
});

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.verify);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_VERDICT_INPUT" }, { status: 400 });
  const { tenantId, hotelId } = context.ctx;
  const directive = await prisma.planningDirective.findFirst({
    where: { id, tenantId, ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}) },
    select: { id: true },
  });
  if (!directive) return NextResponse.json({ error: "DIRECTIVE_NOT_FOUND" }, { status: 404 });
  try {
    const verdict = await recordVerdict({
      tenantId,
      artefactType: "DIRECTIVE",
      artefactId: id,
      verdict: parsed.data.verdict,
      reason: parsed.data.reason ?? null,
      verifierId: context.ctx.actor.id,
      actorRole: context.ctx.actor.platformRole,
    });
    return NextResponse.json({ verdict }, { status: 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
