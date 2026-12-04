import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, success } from "@/lib/api-utils";

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  const notifications = await prisma.notification.findMany({
    where: { tenantId: auth.tenantId, userId: auth.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  }).catch(() => []);
  return success({ notifications });
}, { rateLimit: "api" });
