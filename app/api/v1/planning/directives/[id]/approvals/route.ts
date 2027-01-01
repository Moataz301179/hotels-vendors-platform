import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { approveArtefact } from "@/lib/planning/service";
import { financeAuthorityAllowed, planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

type RouteContext = { params: Promise<{ id: string }> };

const schema = z.object({
  authority: z.enum(["HOTEL_SUPERVISION", "FINANCE_DIRECTIVE"]),
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().max(2000).optional(),
});

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  const context = await planningContext();
  if (!context.ok) return context.response;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_APPROVAL_INPUT" }, { status: 400 });
  const { authority, decision, reason } = parsed.data;

  if (authority === "FINANCE_DIRECTIVE") {
    if (!financeAuthorityAllowed(context.ctx.actor)) {
      return NextResponse.json({ error: "FINANCE_AUTHORITY_REQUIRED", detail: "Finance approval belongs to the financial controller, owner or platform admin." }, { status: 403 });
    }
    const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.approveDirective);
    if (denied) return denied;
  } else {
    const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
    if (denied) return denied;
  }

  const { tenantId, hotelId } = context.ctx;
  const directive = await prisma.planningDirective.findFirst({
    where: { id, tenantId, ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}) },
    select: { id: true },
  });
  if (!directive) return NextResponse.json({ error: "DIRECTIVE_NOT_FOUND" }, { status: 404 });

  try {
    const approval = await approveArtefact({
      tenantId,
      artefactType: "DIRECTIVE",
      artefactId: id,
      authority,
      decision,
      actorId: context.ctx.actor.id,
      reason: reason ?? null,
      actorRole: context.ctx.actor.platformRole,
    });
    return NextResponse.json({ approval }, { status: 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
