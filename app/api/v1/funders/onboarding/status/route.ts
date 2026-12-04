import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, validateQuery } from "@/lib/api-utils";
import { z } from "zod";
const Q = z.object({ funderId: z.string().optional() });
export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  const q = validateQuery(Q, request.nextUrl.searchParams);
  const sessions = await prisma.funderOnboardingSession.findMany({ where: { tenantId: auth.tenantId, userId: auth.userId, ...(q.funderId?{funderId:q.funderId}:{}) }, orderBy: { updatedAt: "desc" } });
  return success({ sessions });
}, { rateLimit: "api" });
