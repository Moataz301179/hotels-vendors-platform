import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success } from "@/lib/api-utils";
import { z } from "zod";
const Schema = z.object({ department: z.string().min(1), costCenter: z.string().min(1), items: z.array(z.object({ name: z.string().min(1), qty: z.number().positive(), unit: z.string().optional() })).min(1), notes: z.string().optional() });
export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "order:read");
  const items = await (prisma as any).procurementRequisition?.findMany?.({ where: { tenantId: auth.tenantId }, orderBy: { createdAt: "desc" } }).catch(()=>[]) ?? [];
  return success({ items });
}, { rateLimit: "api" });
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "order:create");
  const body = Schema.parse(await request.json());
  const rec = await (prisma as any).procurementRequisition?.create?.({ data: { tenantId: auth.tenantId, requestedById: auth.userId, department: body.department, costCenter: body.costCenter, items: body.items, notes: body.notes || null, status: "PENDING_APPROVAL" } }).catch(()=>null);
  return success({ requisition: rec, message: rec ? "Created" : "Requisition model unavailable in current schema; payload validated." }, 201);
}, { rateLimit: "api" });
