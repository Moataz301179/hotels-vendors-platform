import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success } from "@/lib/api-utils";
import { enqueueOutbox } from "@/lib/hovin/outbox";
import { z } from "zod";

const Schema = z.object({
  entity: z.enum(["PO","GRN","INVOICE","CREDIT_NOTE","DEBIT_NOTE"]),
  entityId: z.string().min(1),
  payload: z.record(z.unknown()),
});

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "admin:read");
  const items = await prisma.erpOutbox.findMany({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" }, take: 100 }).catch(() => []);
  return success({ items });
}, { rateLimit: "api" });

export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "admin:manage_platform");
  const body = Schema.parse(await request.json());
  const item = await enqueueOutbox({ tenantId: auth.tenantId, entity: body.entity, entityId: body.entityId, payload: body.payload as Record<string, unknown> });
  return success({ item }, 201);
}, { rateLimit: "api" });
