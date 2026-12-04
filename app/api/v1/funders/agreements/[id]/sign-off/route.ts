import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { z } from "zod";
const Schema = z.object({ sessionId: z.string().min(1), accepted: z.literal(true) });
export const POST = apiRoute(async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  const body = Schema.parse(await request.json());
  const s = await prisma.funderOnboardingSession.findFirst({ where: { id: body.sessionId, tenantId: auth.tenantId, userId: auth.userId } });
  if (!s) return error("Session not found", 404);
  const updated = await prisma.funderOnboardingSession.update({ where: { id: s.id }, data: { agreementId: id, agreementSignedAt: new Date(), status: "DOCS_PENDING_SIGN_OFF" } as any });
  return success({ session: updated });
}, { rateLimit: "api" });
