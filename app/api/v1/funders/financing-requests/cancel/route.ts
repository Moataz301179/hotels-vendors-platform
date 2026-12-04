import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success, error } from "@/lib/api-utils";
import { z } from "zod";
const Schema = z.object({ requestId: z.string().min(1) });
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "financing:manage");
  const body = Schema.parse(await request.json());
  const fr = await prisma.financingRequest.findFirst({ where: { id: body.requestId, tenantId: auth.tenantId } });
  if (!fr) return error("Request not found", 404);
  const updated = await prisma.financingRequest.update({ where: { id: fr.id }, data: { status: "CANCELLED" } as any });
  return success({ request: updated });
}, { rateLimit: "api" });
