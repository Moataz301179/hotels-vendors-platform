import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { planningContext, planningPermission } from "@/lib/planning/http";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
  if (denied) return denied;
  const { tenantId, hotelId } = context.ctx;
  const directive = await prisma.planningDirective.findFirst({
    where: {
      id,
      tenantId,
      ...(hotelId ? { OR: [{ propertyId: hotelId }, { propertyId: null }] } : {}),
    },
    include: {
      allocations: true,
      schedules: { include: { lines: true }, orderBy: { weekStart: "asc" } },
      approvals: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!directive) return NextResponse.json({ error: "DIRECTIVE_NOT_FOUND" }, { status: 404 });
  const verdicts = await prisma.planningAuditVerdict.findMany({
    where: { tenantId, artefactType: "DIRECTIVE", artefactId: directive.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ directive, verdicts }, { headers: { "Cache-Control": "private, no-store" } });
}
