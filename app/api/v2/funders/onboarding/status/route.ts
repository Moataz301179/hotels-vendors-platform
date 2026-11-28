import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { PermissionDeniedError, requirePermission } from "@/lib/auth/rbac";

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  try { await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, "financing:manage"); }
  catch (e) { if (e instanceof PermissionDeniedError) return NextResponse.json({ error: "FINANCING_MANAGE_PERMISSION_REQUIRED" }, { status: 403 }); throw e; }
  const funderId = new URL(request.url).searchParams.get("funderId") || undefined;
  const sessions = await prisma.funderOnboardingSession.findMany({ where: { tenantId: actor.tenantId, userId: actor.id, ...(funderId ? { funderId } : {}) }, orderBy: { createdAt: "desc" }, take: 20 });
  return NextResponse.json({ sessions });
}
