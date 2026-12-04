import { requireActiveEligibility } from "@/lib/auth/eligibility";
import { NextRequest } from "next/server";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { evaluateAuthority } from "@/lib/auth/authority-matrix";
import { z } from "zod";

const DecisionSchema = z.object({
  action: z.string().min(1).max(64).optional(),
  state: z.string().min(1).max(64).optional(),
});

/**
 * Legacy decision endpoint - secured.
 * G1/G2: auth + RBAC + tenant scoping enforced.
 * Uses real authority evaluation; does not trust client-supplied actor/role.
 */
export const POST = apiRoute(async (request: NextRequest, context: { params: Promise<{ id: string }> }) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "order:approve");
  if (auth.platformRole !== "ADMIN") await requireActiveEligibility(auth.userId);

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  DecisionSchema.parse(body);

  const order = await prisma.order.findUnique({
    where: { id },
    select: { id: true, tenantId: true },
  });
  if (!order || order.tenantId !== auth.tenantId) {
    return error("Order not found", 404);
  }

  const evaluation = await evaluateAuthority(order.id, {
    userId: auth.userId,
    userRole: auth.platformRole as any,
    tenantId: auth.tenantId,
    ipAddress: request.headers.get("x-forwarded-for") || undefined,
    userAgent: request.headers.get("user-agent") ?? undefined,
  });

  return success({
    orderId: order.id,
    action: body.action ?? body.state ?? "EVALUATED",
    authorizationPassed: evaluation.canProceed,
    evaluation,
  });
}, { rateLimit: "api" });
