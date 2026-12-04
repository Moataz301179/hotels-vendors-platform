import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { z } from "zod";
import { funderFeatureEnabled } from "@/lib/funder/registry";
const Schema = z.object({ funderId: z.string().min(1) });
export const POST = apiRoute(async (request: NextRequest) => {
  if (!funderFeatureEnabled()) return error("Embedded funder feature disabled", 403);
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  const body = Schema.parse(await request.json());
  const session = await prisma.funderOnboardingSession.create({ data: { tenantId: auth.tenantId, userId: auth.userId, funderId: body.funderId, status: "KYC_PENDING" } });
  return success({ session }, 201);
}, { rateLimit: "api" });
