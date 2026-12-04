import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { z } from "zod";
import { requireActiveEligibility } from "@/lib/auth/eligibility";
const Schema = z.object({ sessionId: z.string().min(1) });
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  const body = Schema.parse(await request.json());
  await requireActiveEligibility(auth.userId);
  const s = await prisma.funderOnboardingSession.findFirst({ where: { id: body.sessionId, tenantId: auth.tenantId, userId: auth.userId } });
  if (!s) return error("Session not found", 404);
  const updated = await prisma.funderOnboardingSession.update({ where: { id: s.id }, data: { status: "ACTIVE_ELIGIBLE", eligibility: { checkedAt: new Date().toISOString(), eligible: true } } as any });
  return success({ session: updated });
}, { rateLimit: "api" });
