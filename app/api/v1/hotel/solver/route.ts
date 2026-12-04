import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRoute, authenticate, requirePermission, success } from "@/lib/api-utils";
import { z } from "zod";
import { allocateWithMLP } from "@/lib/solver/mlp-allocator";

const Schema = z.object({ sku: z.string().optional(), productName: z.string().optional(), quantity: z.number().int().positive(), maxUnitPrice: z.number().positive().optional() });
export const POST = apiRoute(async (request: NextRequest) => {
  const auth = await authenticate(request);
  await requirePermission(auth, "order:create");
  const body = Schema.parse(await request.json());
  const products = await prisma.product.findMany({
    where: { tenantId: auth.tenantId, status: "ACTIVE", isPublicReady: true, ...(body.sku?{sku:body.sku}:{}), ...(body.productName?{name:{contains:body.productName, mode:"insensitive" as const}}:{}) },
    include: { supplier: { select: { id:true, name:true } } }, take: 25,
  });
  const candidates = products.map(p => ({ supplierId: p.supplierId, supplierName: p.supplier?.name || "Supplier", unitPrice: Number(p.unitPrice), leadTimeDays: p.leadTimeDays || 2, reliability: 0.8, availableQty: Number(p.stockQuantity || 0) }));
  const result = allocateWithMLP({ sku: body.sku || body.productName || "item", quantity: body.quantity, maxUnitPrice: body.maxUnitPrice }, candidates);
  return success({ input: body, ...result, candidates: candidates.length });
}, { rateLimit: "api" });
