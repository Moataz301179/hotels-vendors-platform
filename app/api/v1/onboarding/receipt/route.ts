import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, success, error } from "@/lib/api-utils";

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  const user = await prisma.user.findUnique({ where: { id: auth.userId }, select: { tenantId: true, platformRole: true } });
  if (!user) return error("Unauthorized", 401);
  const progress = await prisma.onboardingProgress.findUnique({ where: { userId: auth.userId }, include: { authorityReceipts: { orderBy: { signedAt: "desc" }, take: 1 } } });
  const receipt = progress?.authorityReceipts?.[0];
  if (!receipt) return success({ receipt: null });
  if (auth.platformRole !== "ADMIN" && receipt.tenantId !== user.tenantId) return error("Forbidden", 403);
  return success({ receipt, eligibilityStatus: progress?.eligibilityStatus ?? null, overallStatus: progress?.overallStatus ?? null });
}, { rateLimit: "api" });
