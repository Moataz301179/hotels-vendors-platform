import { NextResponse } from "next/server";
import { z } from "zod";
import { PLANNING_PERMISSIONS } from "@/lib/planning/rules";
import { requestChange } from "@/lib/planning/service";
import { planningContext, planningErrorResponse, planningPermission } from "@/lib/planning/http";

const schema = z.object({
  artefactType: z.enum(["DIRECTIVE", "SCHEDULE"]),
  artefactId: z.string().min(1),
  reason: z.string().min(3).max(2000),
  proposedPatch: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const context = await planningContext();
  if (!context.ok) return context.response;
  const denied = await planningPermission(context.ctx, PLANNING_PERMISSIONS.supervise);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_CHANGE_REQUEST_INPUT" }, { status: 400 });
  try {
    const changeRequest = await requestChange({
      tenantId: context.ctx.tenantId,
      artefactType: parsed.data.artefactType,
      artefactId: parsed.data.artefactId,
      requestedById: context.ctx.actor.id,
      reason: parsed.data.reason,
      proposedPatch: parsed.data.proposedPatch ?? null,
    });
    return NextResponse.json({ changeRequest }, { status: 201 });
  } catch (error) {
    return planningErrorResponse(error);
  }
}
